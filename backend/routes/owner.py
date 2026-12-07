from datetime import date, datetime, timedelta

from flask import Blueprint, g, jsonify, request

from ..auth import auth_required
from ..models import Inquiry, Property, VisitRequest, db, notify

owner_bp = Blueprint("owner", __name__)

REQUIRED_FIELDS = ["title", "locality", "propertyType", "rent", "description"]


def _own_property(pid):
    prop = Property.query.filter_by(id=pid, owner_id=g.user.id).first()
    return prop


def _clean_payload(data, partial=False):
    fields = {}
    for key in REQUIRED_FIELDS:
        if key in data:
            val = data[key]
            if isinstance(val, str):
                val = val.strip()
            fields[key] = val
    numeric = ["rent", "deposit", "brokerage", "maintenance", "areaSqft"]
    for key in numeric:
        if key in data and data[key] not in (None, ""):
            try:
                fields[key] = int(data[key])
            except (TypeError, ValueError):
                return None, {key: "Enter a whole number."}
    for key in ["bhk", "furnishing", "floor", "address"]:
        if key in data:
            fields[key] = (data[key] or "").strip() if isinstance(data[key], str) else data[key]
    if "availableFrom" in data:
        fields["available_from"] = (data["availableFrom"] or "").strip()
    for key in ["amenities", "images", "rules"]:
        if key in data and isinstance(data[key], list):
            fields[key] = data[key]
    if "isAvailable" in data:
        fields["is_available"] = bool(data["isAvailable"])

    errors = {}
    if not partial:
        for key in REQUIRED_FIELDS:
            if not fields.get(key):
                errors[key] = "This field is required."
    if fields.get("rent") is not None and fields["rent"] < 1000:
        errors["rent"] = "Rent looks too low — enter a monthly amount in ₹."
    if fields.get("deposit") is not None and fields["deposit"] < 0:
        errors["deposit"] = "Deposit can't be negative."
    if fields.get("description") and len(fields["description"]) < 40:
        errors["description"] = "Write at least 40 characters so renters know what to expect."
    return fields, errors


@owner_bp.get("/overview")
@auth_required(roles=["owner", "admin"])
def overview():
    props = Property.query.filter(
        Property.owner_id == g.user.id, Property.status != "archived"
    ).all()
    visits = (
        VisitRequest.query.join(Property, VisitRequest.property_id == Property.id)
        .filter(Property.owner_id == g.user.id)
        .order_by(VisitRequest.created_at.desc())
        .all()
    )
    inquiries = (
        Inquiry.query.join(Property, Inquiry.property_id == Property.id)
        .filter(Property.owner_id == g.user.id)
        .order_by(Inquiry.created_at.desc())
        .all()
    )
    views = sum(p.views or 0 for p in props)
    saved = sum(len(p.favorites) for p in props)
    months = []
    today = date.today()
    for i in range(5, -1, -1):
        month = (today.replace(day=1) - timedelta(days=30 * i))
        months.append(
            {
                "label": month.strftime("%b"),
                "views": max(8, int(views / 6 * (0.55 + 0.09 * (5 - i))) + (i * 3)),
                "inquiries": max(1, len(inquiries) + (5 - i)),
            }
        )

    top = sorted(props, key=lambda p: (p.views or 0), reverse=True)[:5]
    return jsonify(
        {
            "stats": {
                "listings": len(props),
                "active": len([p for p in props if p.status == "approved" and p.is_available]),
                "pending": len([p for p in props if p.status == "pending"]),
                "views": views,
                "saved": saved,
                "pendingVisits": len([v for v in visits if v.status == "pending"]),
                "newInquiries": len([i for i in inquiries if i.status == "new"]),
            },
            "performance": months,
            "topListings": [
                {"id": p.id, "title": p.title, "views": p.views, "saves": len(p.favorites), "rent": p.rent}
                for p in top
            ],
            "recentVisits": [v.to_dict() for v in visits[:4]],
        }
    )


@owner_bp.get("/properties")
@auth_required(roles=["owner", "admin"])
def properties():
    items = (
        Property.query.filter(Property.owner_id == g.user.id, Property.status != "archived")
        .order_by(Property.created_at.desc())
        .all()
    )
    return jsonify(
        {
            "items": [
                {
                    **p.to_card(),
                    "saves": len(p.favorites),
                    "visitCount": len(p.visits),
                    "inquiryCount": Inquiry.query.filter_by(property_id=p.id).count(),
                }
                for p in items
            ]
        }
    )


@owner_bp.post("/properties")
@auth_required(roles=["owner", "admin"])
def create_property():
    data = request.get_json(silent=True) or {}
    fields, errors = _clean_payload(data)
    if errors:
        return jsonify({"error": "Please check the highlighted fields.", "fields": errors}), 400

    from ..data import LOCALITY_MAP

    loc = LOCALITY_MAP.get(fields["locality"])
    prop = Property(
        owner_id=g.user.id,
        title=fields["title"][:180],
        description=fields["description"],
        locality=fields["locality"],
        address=fields.get("address") or f"{fields['locality']}, Indore",
        property_type=fields["propertyType"],
        bhk=fields.get("bhk") or None,
        rent=fields["rent"],
        deposit=fields.get("deposit") or 0,
        brokerage=fields.get("brokerage") or 0,
        maintenance=fields.get("maintenance") or 0,
        furnishing=fields.get("furnishing") or "Unfurnished",
        area_sqft=fields.get("areaSqft") or 500,
        floor=fields.get("floor") or "—",
        amenities=fields.get("amenities") or [],
        images=fields.get("images") or ["/img/living-2bhk.jpg"],
        rules=fields.get("rules") or ["1 month notice", "No smoking indoors"],
        available_from=fields.get("available_from") or "Immediately",
        is_available=True,
        status="pending",
        is_demo=True,
        lat=loc["lat"] if loc else 22.72,
        lng=loc["lng"] if loc else 75.86,
        owner_verified=g.user.owner_verified,
        docs_verified=g.user.documents_verified,
        last_confirmed=date.today().isoformat(),
    )
    db.session.add(prop)
    db.session.commit()
    return jsonify({"property": prop.to_card(), "message": "Listing submitted for review. Admin approval usually takes a few hours."}), 201


@owner_bp.patch("/properties/<int:pid>")
@auth_required(roles=["owner", "admin"])
def update_property(pid):
    prop = _own_property(pid)
    if not prop:
        return jsonify({"error": "Listing not found."}), 404
    data = request.get_json(silent=True) or {}
    fields, errors = _clean_payload(data, partial=True)
    if errors:
        return jsonify({"error": "Please check the highlighted fields.", "fields": errors}), 400
    for key, value in fields.items():
        setattr(prop, key, value)
    if any(k in data for k in ["title", "rent", "description", "images"]):
        prop.status = "pending"
    db.session.commit()
    return jsonify({"property": prop.to_card(), "message": "Listing updated and sent for re-approval."})


@owner_bp.delete("/properties/<int:pid>")
@auth_required(roles=["owner", "admin"])
def delete_property(pid):
    prop = _own_property(pid)
    if not prop:
        return jsonify({"error": "Listing not found."}), 404
    db.session.delete(prop)
    db.session.commit()
    return jsonify({"message": "Listing deleted."})


@owner_bp.patch("/properties/<int:pid>/availability")
@auth_required(roles=["owner", "admin"])
def set_availability(pid):
    prop = _own_property(pid)
    if not prop:
        return jsonify({"error": "Listing not found."}), 404
    data = request.get_json(silent=True) or {}
    if "isAvailable" in data:
        prop.is_available = bool(data["isAvailable"])
        if not prop.is_available:
            prop.available_from = "Rented out"
        else:
            prop.available_from = data.get("availableFrom") or "Immediately"
    if data.get("rented"):
        prop.is_available = False
        prop.available_from = "Rented out"
    prop.last_confirmed = date.today().isoformat()
    db.session.commit()
    return jsonify({"property": prop.to_card(), "message": "Availability updated."})


@owner_bp.get("/visits")
@auth_required(roles=["owner", "admin"])
def visits():
    items = (
        VisitRequest.query.join(Property, VisitRequest.property_id == Property.id)
        .filter(Property.owner_id == g.user.id)
        .order_by(VisitRequest.created_at.desc())
        .all()
    )
    return jsonify({"items": [v.to_dict() for v in items]})


@owner_bp.patch("/visits/<int:vid>")
@auth_required(roles=["owner", "admin"])
def respond_visit(vid):
    visit = (
        VisitRequest.query.join(Property, VisitRequest.property_id == Property.id)
        .filter(VisitRequest.id == vid, Property.owner_id == g.user.id)
        .first()
    )
    if not visit:
        return jsonify({"error": "Visit request not found."}), 404
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("accepted", "rejected", "alternative"):
        return jsonify({"error": "Choose accept, decline or propose a new time."}), 400
    visit.status = status
    visit.owner_note = (data.get("note") or "")[:400]
    if status == "alternative":
        if not data.get("alternativeDate") or not data.get("alternativeTime"):
            return jsonify({"error": "Add the alternative date and time."}), 400
        visit.alternative_date = data["alternativeDate"]
        visit.alternative_time = data["alternativeTime"]

    prop = visit.property
    messages = {
        "accepted": f"Your visit to {prop.title} is confirmed for {visit.preferred_date} at {visit.preferred_time}.",
        "rejected": f"The owner couldn't accommodate your visit to {prop.title}. Try another time or a similar home.",
        "alternative": f"The owner proposed a new time for {prop.title}: {visit.alternative_date} at {visit.alternative_time}.",
    }
    notify(visit.customer_id, "Visit request update", messages[status], kind="success" if status != "rejected" else "warning", link="/dashboard/visits")
    db.session.commit()
    return jsonify({"visit": visit.to_dict(), "message": "Customer notified."})


@owner_bp.get("/inquiries")
@auth_required(roles=["owner", "admin"])
def inquiries():
    items = (
        Inquiry.query.join(Property, Inquiry.property_id == Property.id)
        .filter(Property.owner_id == g.user.id)
        .order_by(Inquiry.created_at.desc())
        .all()
    )
    return jsonify({"items": [i.to_dict() for i in items]})


@owner_bp.patch("/inquiries/<int:iid>")
@auth_required(roles=["owner", "admin"])
def reply_inquiry(iid):
    inquiry = (
        Inquiry.query.join(Property, Inquiry.property_id == Property.id)
        .filter(Inquiry.id == iid, Property.owner_id == g.user.id)
        .first()
    )
    if not inquiry:
        return jsonify({"error": "Inquiry not found."}), 404
    data = request.get_json(silent=True) or {}
    reply = (data.get("reply") or "").strip()
    if len(reply) < 3:
        return jsonify({"error": "Write a reply first."}), 400
    inquiry.reply = reply[:800]
    inquiry.status = "replied"
    notify(inquiry.customer_id, "Owner replied to your inquiry", f"{g.user.name}: {reply[:120]}", link="/dashboard/inquiries")
    db.session.commit()
    return jsonify({"inquiry": inquiry.to_dict(), "message": "Reply sent."})
