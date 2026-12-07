from datetime import date, datetime

from flask import Blueprint, g, jsonify, request

from ..auth import auth_required
from ..data import AMENITY_LABELS
from ..matching import score_property
from ..models import Favorite, Inquiry, Notification, Property, VisitRequest, db, notify

customer_bp = Blueprint("customer", __name__)


def _saved_props(user_id):
    favs = Favorite.query.filter_by(user_id=user_id).order_by(Favorite.created_at.desc()).all()
    return [f.property.to_card() for f in favs if f.property and f.property.status == "approved"]


@customer_bp.get("/overview")
@auth_required()
def overview():
    saved = _saved_props(g.user.id)
    visits = (
        VisitRequest.query.filter_by(customer_id=g.user.id)
        .order_by(VisitRequest.created_at.desc())
        .all()
    )
    unread = Notification.query.filter_by(user_id=g.user.id, is_read=False).count()
    upcoming = [v for v in visits if v.status in ("pending", "accepted", "alternative")]
    return jsonify(
        {
            "stats": {
                "saved": len(saved),
                "activeVisits": len(upcoming),
                "confirmedVisits": len([v for v in visits if v.status == "accepted"]),
                "unreadNotifications": unread,
            },
            "upcomingVisits": [v.to_dict() for v in upcoming[:4]],
            "savedPreview": saved[:3],
            "notifications": [n.to_dict() for n in Notification.query.filter_by(user_id=g.user.id)
                              .order_by(Notification.created_at.desc()).limit(4).all()],
        }
    )


@customer_bp.get("/favorites")
@auth_required()
def favorites():
    return jsonify({"items": _saved_props(g.user.id)})


@customer_bp.post("/favorites/<int:pid>")
@auth_required()
def toggle_favorite(pid):
    prop = Property.query.get_or_404(pid)
    fav = Favorite.query.filter_by(user_id=g.user.id, property_id=pid).first()
    if fav:
        db.session.delete(fav)
        db.session.commit()
        return jsonify({"saved": False, "message": f"Removed “{prop.title}” from saved homes."})
    db.session.add(Favorite(user_id=g.user.id, property_id=pid))
    db.session.commit()
    return jsonify({"saved": True, "message": f"Saved “{prop.title}”."})


@customer_bp.get("/visits")
@auth_required()
def visits():
    items = (
        VisitRequest.query.filter_by(customer_id=g.user.id)
        .order_by(VisitRequest.created_at.desc())
        .all()
    )
    return jsonify({"items": [v.to_dict() for v in items]})


@customer_bp.post("/visits")
@auth_required()
def create_visit():
    data = request.get_json(silent=True) or {}
    pid = data.get("propertyId")
    prop = Property.query.get(pid) if pid else None
    if not prop:
        return jsonify({"error": "Choose a property to visit."}), 400
    if prop.status != "approved":
        return jsonify({"error": "This listing isn't accepting visits yet."}), 400
    errors = {}
    if not data.get("preferredDate"):
        errors["preferredDate"] = "Pick a date."
    if not data.get("preferredTime"):
        errors["preferredTime"] = "Pick a time."
    if errors:
        return jsonify({"error": "Please pick a date and time.", "fields": errors}), 400
    if data["preferredDate"] < date.today().isoformat():
        return jsonify({"error": "Please choose today or a future date.", "fields": {"preferredDate": "Date is in the past."}}), 400

    existing = VisitRequest.query.filter_by(
        customer_id=g.user.id, property_id=prop.id, status="pending"
    ).first()
    if existing:
        return jsonify({"error": "You already have a pending visit request for this home."}), 409

    visit = VisitRequest(
        property_id=prop.id,
        customer_id=g.user.id,
        preferred_date=data["preferredDate"],
        preferred_time=data["preferredTime"],
        message=(data.get("message") or "")[:500],
        status="pending",
    )
    db.session.add(visit)
    notify(
        prop.owner_id,
        "New visit request",
        f"{g.user.name} requested a visit to {prop.title} on {data['preferredDate']} at {data['preferredTime']}.",
        kind="info",
        link="/owner/visits",
    )
    db.session.commit()
    return jsonify({"visit": visit.to_dict(), "message": "Visit requested. The owner usually responds within a day."}), 201


@customer_bp.get("/inquiries")
@auth_required()
def inquiries():
    items = Inquiry.query.filter_by(customer_id=g.user.id).order_by(Inquiry.created_at.desc()).all()
    return jsonify({"items": [i.to_dict() for i in items]})


@customer_bp.post("/inquiries")
@auth_required()
def create_inquiry():
    data = request.get_json(silent=True) or {}
    prop = Property.query.get(data.get("propertyId") or 0)
    if not prop:
        return jsonify({"error": "Choose a property to enquire about."}), 400
    message = (data.get("message") or "").strip()
    if len(message) < 10:
        return jsonify({"error": "Tell the owner a little more (at least 10 characters).", "fields": {"message": "Too short."}}), 400
    inquiry = Inquiry(property_id=prop.id, customer_id=g.user.id, message=message[:800])
    db.session.add(inquiry)
    notify(prop.owner_id, "New booking inquiry", f"{g.user.name} asked about {prop.title}.", link="/owner/inquiries")
    db.session.commit()
    return jsonify({"inquiry": inquiry.to_dict(), "message": "Inquiry sent to the owner."}), 201


@customer_bp.get("/notifications")
@auth_required()
def notifications():
    items = Notification.query.filter_by(user_id=g.user.id).order_by(Notification.created_at.desc()).all()
    return jsonify({"items": [n.to_dict() for n in items], "unread": len([n for n in items if not n.is_read])})


@customer_bp.post("/notifications/<int:nid>/read")
@auth_required()
def read_notification(nid):
    n = Notification.query.filter_by(id=nid, user_id=g.user.id).first_or_404()
    n.is_read = True
    db.session.commit()
    return jsonify({"notification": n.to_dict()})


@customer_bp.post("/notifications/read-all")
@auth_required()
def read_all():
    Notification.query.filter_by(user_id=g.user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All caught up."})


@customer_bp.get("/compare")
@auth_required()
def compare():
    ids = request.args.get("ids", "")
    id_list = [int(i) for i in ids.split(",") if i.isdigit()][:3]
    props = Property.query.filter(Property.id.in_(id_list)).all() if id_list else []
    ordered = sorted(props, key=lambda p: id_list.index(p.id))
    return jsonify(
        {
            "items": [p.to_card() for p in ordered],
            "amenityLabels": AMENITY_LABELS,
            "notice": "Move-in costs are calculated from the listing's demo rent, deposit and fees.",
        }
    )


@customer_bp.post("/score-preview")
@auth_required()
def score_preview():
    data = request.get_json(silent=True) or {}
    prop = Property.query.get(data.get("propertyId") or 0)
    if not prop:
        return jsonify({"error": "Property not found."}), 404
    result = score_property(prop.to_card(), data.get("preferences") or {})
    return jsonify({"match": result})
