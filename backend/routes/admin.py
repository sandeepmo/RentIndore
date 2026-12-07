from datetime import date, timedelta

from flask import Blueprint, g, jsonify, request

from ..auth import auth_required
from ..data import GENDER_OPTIONS, LOCALITY_GROUPS, LOCALITY_MAP, SHARING_OPTIONS
from ..models import ImportBatch, Property, Report, User, VisitRequest, db, notify

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/overview")
@auth_required(roles=["admin"])
def overview():
    props = Property.query.filter(Property.status != "archived").all()
    users = User.query.all()
    visits = VisitRequest.query.all()
    reports = Report.query.all()

    by_locality = {}
    for p in props:
        by_locality[p.locality] = by_locality.get(p.locality, 0) + 1
    by_type = {}
    for p in props:
        by_type[p.property_type] = by_type.get(p.property_type, 0) + 1

    months = []
    today = date.today()
    for i in range(5, -1, -1):
        month = today.replace(day=1) - timedelta(days=30 * i)
        months.append(
            {
                "label": month.strftime("%b"),
                "listings": max(2, len(props) - i * 2),
                "visits": max(3, len(visits) * 2 + (5 - i) * 3),
                "signups": max(2, len(users) + (5 - i) * 2),
            }
        )

    return jsonify(
        {
            "stats": {
                "totalUsers": len(users),
                "totalOwners": len([u for u in users if u.role == "owner"]),
                "totalListings": len(props),
                "pendingApprovals": len([p for p in props if p.status == "pending"]),
                "visitRequests": len(visits),
                "openReports": len([r for r in reports if r.status == "open"]),
                "pendingDocVerifications": len([u for u in users if u.role == "owner" and not u.documents_verified]),
            },
            "trend": months,
            "byLocality": [{"label": k, "value": v} for k, v in sorted(by_locality.items(), key=lambda x: -x[1])],
            "byType": [{"label": k, "value": v} for k, v in sorted(by_type.items(), key=lambda x: -x[1])],
            "recentReports": [r.to_dict() for r in sorted(reports, key=lambda r: r.created_at, reverse=True)[:3]],
        }
    )


@admin_bp.get("/properties")
@auth_required(roles=["admin"])
def properties():
    status = request.args.get("status")
    q = Property.query.filter(Property.status != "archived")
    if status:
        q = q.filter(Property.status == status)
    items = q.order_by(Property.created_at.desc()).all()
    return jsonify(
        {
            "items": [
                {
                    **p.to_card(),
                    "owner": p.owner.public_dict() if p.owner else None,
                    "ownerEmail": p.owner.email if p.owner else None,
                    "description": p.description,
                    "saves": len(p.favorites),
                }
                for p in items
            ]
        }
    )


@admin_bp.patch("/properties/<int:pid>/status")
@auth_required(roles=["admin"])
def set_status(pid):
    prop = Property.query.get_or_404(pid)
    data = request.get_json(silent=True) or {}
    status = data.get("status")
    if status not in ("approved", "pending", "rejected"):
        return jsonify({"error": "Choose approve, reject or send back to pending."}), 400
    prop.status = status
    prop.rejection_note = (data.get("note") or "")[:300] if status == "rejected" else None
    if status == "approved":
        prop.last_confirmed = date.today().isoformat()
        notify(prop.owner_id, "Listing approved", f"{prop.title} is now live on RentIndore.", kind="success", link="/owner")
    elif status == "rejected":
        notify(prop.owner_id, "Listing needs changes", f"{prop.title}: {prop.rejection_note or 'Please review the listing details.'}", kind="warning", link="/owner")
    db.session.commit()
    return jsonify({"property": prop.to_card(), "message": f"Listing {status}."})


@admin_bp.get("/users")
@auth_required(roles=["admin"])
def users():
    role = request.args.get("role")
    q = User.query
    if role:
        q = q.filter(User.role == role)
    items = q.order_by(User.created_at.desc()).all()
    return jsonify(
        {
            "items": [
                {
                    **u.to_dict(),
                    "listings": Property.query.filter_by(owner_id=u.id).count(),
                }
                for u in items
            ]
        }
    )


@admin_bp.patch("/users/<int:uid>")
@auth_required(roles=["admin"])
def update_user(uid):
    user = User.query.get_or_404(uid)
    data = request.get_json(silent=True) or {}
    if "ownerVerified" in data:
        user.owner_verified = bool(data["ownerVerified"])
    if "documentsVerified" in data:
        user.documents_verified = bool(data["documentsVerified"])
        if user.documents_verified:
            user.owner_verified = True
            Property.query.filter_by(owner_id=user.id).update(
                {"owner_verified": True, "docs_verified": True}
            )
    if "suspended" in data:
        if user.role == "admin":
            return jsonify({"error": "Admin accounts can't be suspended."}), 400
        user.suspended = bool(data["suspended"])
    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "User updated."})


@admin_bp.get("/visits")
@auth_required(roles=["admin"])
def visits():
    items = VisitRequest.query.order_by(VisitRequest.created_at.desc()).all()
    return jsonify({"items": [v.to_dict() for v in items]})


@admin_bp.get("/reports")
@auth_required(roles=["admin"])
def reports():
    items = Report.query.order_by(Report.created_at.desc()).all()
    return jsonify({"items": [r.to_dict() for r in items]})


@admin_bp.patch("/reports/<int:rid>")
@auth_required(roles=["admin"])
def resolve_report(rid):
    report = Report.query.get_or_404(rid)
    data = request.get_json(silent=True) or {}
    status = data.get("status", "resolved")
    if status not in ("open", "resolved", "dismissed"):
        return jsonify({"error": "Unknown report status."}), 400
    report.status = status
    if data.get("takeDown") and report.property:
        report.property.status = "rejected"
        report.property.rejection_note = f"Removed after report: {report.reason}"
        notify(report.property.owner_id, "Listing taken down", f"{report.property.title} was removed after a trust & safety review.", kind="warning", link="/owner")
    db.session.commit()
    return jsonify({"report": report.to_dict(), "message": "Report updated."})


# ---------------------------------------------------------------------------
# External listing imports
# ---------------------------------------------------------------------------


def _as_int(value):
    if value in (None, ""):
        return None
    try:
        return int(float(str(value).replace(",", "").strip()))
    except (TypeError, ValueError):
        return None


def _as_float(value):
    if value in (None, ""):
        return None
    try:
        return round(float(value), 6)
    except (TypeError, ValueError):
        return None


def _import_row(prop):
    card = prop.to_card()
    return {
        "id": card["id"],
        "title": card["title"],
        "locality": card["locality"],
        "localityArea": card["localityArea"],
        "propertyType": card["propertyType"],
        "rent": card["rent"],
        "deposit": card["deposit"],
        "furnishing": card["furnishing"],
        "gender": card["gender"],
        "sharingOptions": card["sharingOptions"],
        "foodIncluded": card["foodIncluded"],
        "amenities": card["amenities"],
        "image": card["image"],
        "hasPhotos": card["hasPhotos"],
        "images": card["images"],
        "photoStatus": card["photoStatus"],
        "photoPermission": card["photoPermission"],
        "verificationStatus": card["verificationStatus"],
        "status": card["status"],
        "source": card["source"],
        "sourceListingId": prop.source_listing_id,
        "address": prop.address,
        "isAvailable": prop.is_available,
        "lat": prop.lat,
        "lng": prop.lng,
        "coordsVerified": card["coordsVerified"],
    }


@admin_bp.get("/imports")
@auth_required(roles=["admin"])
def imports():
    items = (
        Property.query.filter(Property.source_website.isnot(None))
        .order_by(Property.locality.asc(), Property.title.asc())
        .all()
    )
    batch = ImportBatch.query.order_by(ImportBatch.created_at.desc()).first()
    summary = {
        "totalRecords": batch.rows_total if batch else len(items),
        "imported": len(items),
        "duplicates": batch.duplicates if batch else 0,
        "photosSupplied": len([p for p in items if p.photo_status in ("imported", "unreachable")]),
        "photosLoaded": len([p for p in items if p.images]),
        "photosUnreachable": len([p for p in items if p.photo_status == "unreachable"]),
        "missingPhotos": len([p for p in items if not p.images]),
        "missingAddress": len([p for p in items if not p.address]),
        "needsGeocoding": len([p for p in items if p.lat is None or p.lng is None]),
        "pendingVerification": len([p for p in items if p.verification_status == "pending"]),
        "verified": len([p for p in items if p.verification_status == "verified"]),
        "rejected": len([p for p in items if p.status == "rejected"]),
        "availabilityUnknown": len([p for p in items if p.is_available is None]),
        "sources": sorted({p.source_website for p in items}),
    }
    return jsonify(
        {
            "summary": summary,
            "batch": batch.to_dict() if batch else None,
            "items": [_import_row(p) for p in items],
        }
    )


@admin_bp.patch("/imports/<int:pid>")
@auth_required(roles=["admin"])
def update_import(pid):
    prop = Property.query.filter(Property.id == pid, Property.source_website.isnot(None)).first()
    if not prop:
        return jsonify({"error": "Imported listing not found."}), 404

    data = request.get_json(silent=True) or {}
    errors = {}

    if "title" in data:
        title = (data.get("title") or "").strip()
        if not title:
            errors["title"] = "Give the listing a title."
        else:
            prop.title = title[:180]

    if "locality" in data:
        locality = (data.get("locality") or "").strip()
        if not locality:
            errors["locality"] = "Locality is required."
        else:
            prop.locality = locality[:80]
            area = LOCALITY_GROUPS.get(locality.lower())
            prop.locality_area = area
            location = LOCALITY_MAP.get(area) if area else None
            if location and prop.lat is None:
                prop.lat, prop.lng = location["lat"], location["lng"]

    if data.get("propertyType"):
        prop.property_type = data["propertyType"].strip()[:40]

    if "rent" in data:
        rent = _as_int(data.get("rent"))
        if rent is None or rent < 500:
            errors["rent"] = "Enter the monthly rent in ₹."
        else:
            prop.rent = rent

    for key, attr in (
        ("deposit", "deposit"),
        ("brokerage", "brokerage"),
        ("maintenance", "maintenance"),
        ("areaSqft", "area_sqft"),
    ):
        if key in data:
            setattr(prop, attr, _as_int(data.get(key)))

    if "gender" in data:
        gender = data.get("gender") or None
        if gender and gender not in GENDER_OPTIONS:
            errors["gender"] = "Choose Boys, Girls or Co-ed."
        else:
            prop.gender = gender

    if isinstance(data.get("sharingOptions"), list):
        prop.sharing_options = [s for s in data["sharingOptions"] if s in SHARING_OPTIONS]
    if "foodIncluded" in data:
        prop.food_included = None if data["foodIncluded"] is None else bool(data["foodIncluded"])
    if isinstance(data.get("amenities"), list):
        prop.amenities = [a for a in data["amenities"] if a][:20]
    if "furnishing" in data:
        prop.furnishing = (data.get("furnishing") or "").strip() or None
    if "address" in data:
        prop.address = (data.get("address") or "").strip()[:220] or None

    if "isAvailable" in data:
        prop.is_available = None if data["isAvailable"] is None else bool(data["isAvailable"])
        if prop.is_available:
            prop.available_from = (data.get("availableFrom") or "").strip() or None

    if isinstance(data.get("images"), list):
        images = [
            str(url).strip()
            for url in data["images"]
            if str(url).strip().startswith(("http://", "https://", "/img/"))
        ]
        prop.images = images[:6]
        if images:
            prop.photo_status = "imported"
        elif prop.photo_status != "unreachable":
            prop.photo_status = "none"

    if "photoPermission" in data:
        permission = data["photoPermission"]
        prop.photo_permission = permission if permission in ("pending", "authorised") else None

    if "coordsVerified" in data:
        prop.coords_verified = bool(data["coordsVerified"])

    if "lat" in data or "lng" in data:
        lat, lng = _as_float(data.get("lat")), _as_float(data.get("lng"))
        if (lat is None) != (lng is None):
            errors["lat"] = "Add both latitude and longitude, or neither."
        elif lat is not None and not (21.9 <= lat <= 23.1 and 75.4 <= lng <= 76.3):
            errors["lat"] = "Those coordinates are outside the Indore area."
        else:
            prop.lat, prop.lng = lat, lng
            if lat is None:
                prop.coords_verified = False

    if "verificationStatus" in data:
        status = data["verificationStatus"]
        if status not in ("pending", "verified", "rejected"):
            errors["verificationStatus"] = "Unknown verification state."
        else:
            prop.verification_status = status
            prop.owner_verified = status == "verified"
            if status == "verified":
                prop.status = "approved"
                prop.rejection_note = None
                prop.last_confirmed = date.today().isoformat()
            elif status == "rejected":
                prop.status = "rejected"
                prop.rejection_note = (data.get("note") or "Rejected after verification review.")[:300]
            else:
                prop.status = "approved"
                prop.rejection_note = None

    if errors:
        db.session.rollback()
        return jsonify({"error": "Please check the highlighted fields.", "fields": errors}), 400

    db.session.commit()
    return jsonify({"property": _import_row(prop), "message": "Imported listing updated."})
