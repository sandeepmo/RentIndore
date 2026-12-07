from flask import Blueprint, g, jsonify, request
from sqlalchemy import or_

from ..auth import auth_required, current_user
from ..data import (
    AMENITIES,
    AMENITY_LABELS,
    GENDER_OPTIONS,
    LANDMARKS,
    LOCALITIES,
    PROPERTY_TYPES,
    SHARING_OPTIONS,
)
from ..matching import WEIGHTS, commute_estimate, score_property
from ..models import Favorite, Property, Report, db, notify

properties_bp = Blueprint("properties", __name__)

SORT_OPTIONS = [
    {"key": "recommended", "label": "Recommended"},
    {"key": "rent_asc", "label": "Rent: low to high"},
    {"key": "rent_desc", "label": "Rent: high to low"},
    {"key": "newest", "label": "Newest first"},
    {"key": "rating", "label": "Top rated"},
]

SUGGESTED_SEARCHES = [
    {"label": "PG near Bhawarkua", "q": "PG", "locality": "Bhawarkua"},
    {"label": "Affordable rooms in Rau", "q": "room", "locality": "Rau"},
    {"label": "Furnished flats in Vijay Nagar", "q": "furnished", "locality": "Vijay Nagar"},
    {"label": "Family apartments in Nipania", "q": "2 BHK", "locality": "Nipania"},
    {"label": "Rental homes near SGSITS", "q": "SGSITS", "locality": "Bhawarkua"},
]


def _query_properties():
    return Property.query.filter(Property.status == "approved")


def _count_options(column):
    rows = (
        db.session.query(column, db.func.count(Property.id))
        .filter(Property.status == "approved", column.isnot(None))
        .group_by(column)
        .order_by(column.asc())
        .all()
    )
    return [{"name": name, "count": count} for name, count in rows]


@properties_bp.get("/meta")
def meta():
    return jsonify(
        {
            "localities": LOCALITIES,
            "localityOptions": _count_options(Property.locality),
            "areaOptions": _count_options(Property.locality_area),
            "landmarks": LANDMARKS,
            "propertyTypes": PROPERTY_TYPES,
            "amenities": AMENITIES,
            "genders": GENDER_OPTIONS,
            "sharingOptions": SHARING_OPTIONS,
            "sortOptions": SORT_OPTIONS,
            "suggestedSearches": SUGGESTED_SEARCHES,
            "matchWeights": WEIGHTS,
            "furnishingOptions": ["Furnished", "Semi-Furnished", "Unfurnished"],
            "demoNotice": "Every listing is verified by RentIndore. "
            "Missing details are shown as not listed, never guessed. Commute times are labelled estimates.",
        }
    )


@properties_bp.get("/properties")
def list_properties():
    args = request.args
    q = _query_properties()

    if args.get("locality"):
        # Curated areas also match imported localities grouped onto them.
        names = args["locality"].split(",")
        q = q.filter(or_(Property.locality.in_(names), Property.locality_area.in_(names)))
    if args.get("area"):
        q = q.filter(Property.locality_area.in_(args["area"].split(",")))
    if args.get("type"):
        q = q.filter(Property.property_type.in_(args["type"].split(",")))
    if args.get("gender"):
        q = q.filter(Property.gender.in_(args["gender"].split(",")))
    if args.get("sharing"):
        for option in [o for o in args["sharing"].split(",") if o]:
            q = q.filter(Property.sharing_options.contains(option))
    if args.get("food") == "true":
        q = q.filter(Property.food_included.is_(True))
    if args.get("bhk"):
        q = q.filter(Property.bhk.in_(args["bhk"].split(",")))
    if args.get("furnishing"):
        q = q.filter(Property.furnishing.in_(args["furnishing"].split(",")))
    if args.get("minRent"):
        q = q.filter(Property.rent >= int(args["minRent"]))
    if args.get("maxRent"):
        q = q.filter(Property.rent <= int(args["maxRent"]))
    if args.get("available") == "true":
        q = q.filter(Property.is_available.is_(True))
    if args.get("verified") == "true":
        q = q.filter(Property.verification_status == "verified")
    if args.get("amenities"):
        wanted = [a for a in args["amenities"].split(",") if a]
        for amenity in wanted:
            q = q.filter(Property.amenities.contains(amenity))
    if args.get("q"):
        term = f"%{args['q'].strip()}%"
        q = q.filter(
            or_(
                Property.title.ilike(term),
                Property.locality.ilike(term),
                Property.description.ilike(term),
                Property.property_type.ilike(term),
            )
        )

    sort = args.get("sort", "recommended")
    if sort == "rent_asc":
        q = q.order_by(Property.rent.asc())
    elif sort == "rent_desc":
        q = q.order_by(Property.rent.desc())
    elif sort == "newest":
        q = q.order_by(Property.created_at.desc())
    elif sort == "rating":
        q = q.order_by(Property.rating.desc())
    else:
        q = q.order_by(Property.owner_verified.desc(), Property.rating.desc(), Property.created_at.desc())

    total = q.count()
    page = max(int(args.get("page", 1)), 1)
    per_page = min(max(int(args.get("perPage", 12)), 1), 48)
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    user = current_user()
    saved_ids = set()
    if user:
        saved_ids = {f.property_id for f in Favorite.query.filter_by(user_id=user.id).all()}

    return jsonify(
        {
            "items": [{**p.to_card(), "isSaved": p.id in saved_ids} for p in items],
            "total": total,
            "page": page,
            "perPage": per_page,
            "pages": max((total + per_page - 1) // per_page, 1),
        }
    )


@properties_bp.get("/properties/compare")
def compare_properties():
    ids = [int(i) for i in request.args.get("ids", "").split(",") if i.isdigit()][:3]
    if not ids:
        return jsonify({"items": [], "total": 0})
    props = Property.query.filter(Property.id.in_(ids), Property.status == "approved").all()
    ordered = sorted(props, key=lambda p: ids.index(p.id))
    return jsonify({"items": [p.to_card() for p in ordered], "total": len(ordered)})


@properties_bp.get("/properties/<int:pid>")
def get_property(pid):
    prop = Property.query.get_or_404(pid)
    user = current_user()
    if prop.status != "approved" and (not user or (user.id != prop.owner_id and user.role != "admin")):
        return jsonify({"error": "This listing isn't available."}), 404

    prop.views = (prop.views or 0) + 1
    db.session.commit()

    saved = False
    if user:
        saved = Favorite.query.filter_by(user_id=user.id, property_id=prop.id).first() is not None

    detail = prop.to_detail()
    detail["isSaved"] = saved
    detail["ownerListingCount"] = Property.query.filter_by(owner_id=prop.owner_id, status="approved").count()
    detail["commutes"] = [
        {**c, "landmark": lm["name"]}
        for lm in LANDMARKS
        if (c := commute_estimate(detail, lm["name"])) is not None
    ][:6]

    similar = (
        Property.query.filter(
            Property.status == "approved",
            Property.id != prop.id,
            or_(Property.locality == prop.locality, Property.property_type == prop.property_type),
        )
        .order_by(Property.locality == prop.locality)
        .limit(3)
        .all()
    )
    detail["similar"] = [p.to_card() for p in similar]
    return jsonify({"property": detail})


@properties_bp.post("/properties/<int:pid>/report")
@auth_required()
def report_property(pid):
    prop = Property.query.get_or_404(pid)
    data = request.get_json(silent=True) or {}
    reason = (data.get("reason") or "").strip()
    if not reason:
        return jsonify({"error": "Please choose a reason for reporting."}), 400
    db.session.add(
        Report(property_id=prop.id, user_id=g.user.id, reason=reason[:80], details=(data.get("details") or "")[:600])
    )
    db.session.commit()
    return jsonify({"message": "Thanks — our trust & safety team will review this listing."}), 201


@properties_bp.post("/match")
def match():
    prefs = request.get_json(silent=True) or {}
    user = current_user()

    localities = prefs.get("localities") or []
    types = prefs.get("types") or []
    amenities = prefs.get("amenities") or []
    # Unknown availability (external listings) still counts; only rented-out homes drop out.
    q = _query_properties().filter(Property.is_available.isnot(False))
    if prefs.get("budgetMax"):
        # allow a small stretch above budget so the score can judge it
        q = q.filter(Property.rent <= int(prefs["budgetMax"]) * 1.35)
    if prefs.get("depositMax"):
        q = q.filter(Property.deposit <= int(prefs["depositMax"]) * 1.5)

    candidates = q.all()
    scored = []
    for prop in candidates:
        result = score_property(prop.to_card(), prefs)
        scored.append({**prop.to_card(result), "match": result})

    scored.sort(key=lambda p: (-p["match"]["score"], p["rent"]))

    saved_ids = set()
    if user:
        saved_ids = {f.property_id for f in Favorite.query.filter_by(user_id=user.id).all()}
    for p in scored:
        p["isSaved"] = p["id"] in saved_ids

    return jsonify(
        {
            "results": scored,
            "count": len(scored),
            "weights": WEIGHTS,
            "preferences": prefs,
            "notice": "Match scores are calculated from listing data and your preferences. "
            "Commute times are demo estimates, not live routing.",
        }
    )


@properties_bp.get("/properties/<int:pid>/compare")
def compare_one(pid):
    prop = Property.query.get_or_404(pid)
    return jsonify({"property": prop.to_card()})


@properties_bp.get("/amenities")
def amenities():
    return jsonify({"amenities": AMENITIES, "labels": AMENITY_LABELS})
