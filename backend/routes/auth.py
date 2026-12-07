from flask import Blueprint, g, jsonify, request

from ..auth import auth_required, current_user, issue_token
from ..models import User, db

auth_bp = Blueprint("auth", __name__)

DEMO_ACCOUNTS = [
    {"role": "customer", "label": "Customer", "email": "customer@rentindore.in", "password": "demo1234",
     "name": "Aarav Sharma", "hint": "Student at SGSITS"},
    {"role": "owner", "label": "Owner", "email": "owner@rentindore.in", "password": "demo1234",
     "name": "Ritu Malhotra", "hint": "PGs & family flats"},
    {"role": "admin", "label": "Admin", "email": "admin@rentindore.in", "password": "demo1234",
     "name": "RentIndore Ops", "hint": "Trust & safety"},
]


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    role = data.get("role") or "customer"
    phone = (data.get("phone") or "").strip()

    errors = {}
    if len(name) < 2:
        errors["name"] = "Please enter your full name."
    if "@" not in email or "." not in email.split("@")[-1]:
        errors["email"] = "Enter a valid email address."
    if len(password) < 8:
        errors["password"] = "Use at least 8 characters."
    if role not in ("customer", "owner"):
        errors["role"] = "Choose whether you're looking for a home or listing one."
    if errors:
        return jsonify({"error": "Please fix the highlighted fields.", "fields": errors}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists.", "fields": {"email": "Email already registered."}}), 409

    user = User(name=name, email=email, role=role, phone=phone)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return jsonify({"token": issue_token(user), "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Email or password is incorrect."}), 401
    if user.suspended:
        return jsonify({"error": "This account has been suspended. Contact support."}), 403
    return jsonify({"token": issue_token(user), "user": user.to_dict()})


@auth_bp.get("/me")
def me():
    user = current_user()
    if not user:
        return jsonify({"error": "Not signed in."}), 401
    return jsonify({"user": user.to_dict()})


@auth_bp.patch("/me")
@auth_required()
def update_me():
    data = request.get_json(silent=True) or {}
    user = g.user
    if "name" in data:
        name = (data.get("name") or "").strip()
        if len(name) < 2:
            return jsonify({"error": "Please enter your full name."}), 400
        user.name = name
    if "phone" in data:
        user.phone = (data.get("phone") or "").strip()[:30]
    if "bio" in data:
        user.bio = (data.get("bio") or "").strip()[:400]
    if "city" in data:
        user.city = (data.get("city") or "Indore").strip()[:80]
    db.session.commit()
    return jsonify({"user": user.to_dict()})


@auth_bp.get("/demo-accounts")
def demo_accounts():
    return jsonify({"accounts": DEMO_ACCOUNTS, "notice": "Demo accounts for exploring the product."})
