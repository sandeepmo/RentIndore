from datetime import datetime, date

from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()

# Neutral stand-in for listings with no usable photograph. Never a stock interior.
PLACEHOLDER_IMAGE = "/img/photo-unavailable.svg"


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(180), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="customer")
    phone = db.Column(db.String(30))
    city = db.Column(db.String(80), default="Indore")
    bio = db.Column(db.String(400))
    avatar_tone = db.Column(db.String(20), default="teal")
    owner_verified = db.Column(db.Boolean, default=False)
    documents_verified = db.Column(db.Boolean, default=False)
    suspended = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    properties = db.relationship("Property", backref="owner", lazy=True)

    def set_password(self, raw):
        self.password_hash = generate_password_hash(raw)

    def check_password(self, raw):
        return check_password_hash(self.password_hash, raw)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "phone": self.phone,
            "city": self.city,
            "bio": self.bio,
            "avatarTone": self.avatar_tone,
            "ownerVerified": self.owner_verified,
            "documentsVerified": self.documents_verified,
            "suspended": self.suspended,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "initials": "".join(p[0] for p in self.name.split()[:2]).upper(),
        }

    def public_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "ownerVerified": self.owner_verified,
            "documentsVerified": self.documents_verified,
            "memberSince": self.created_at.year if self.created_at else None,
            "initials": "".join(p[0] for p in self.name.split()[:2]).upper(),
        }


class Property(db.Model):
    __tablename__ = "properties"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    description = db.Column(db.Text, nullable=False)
    locality = db.Column(db.String(80), nullable=False, index=True)
    address = db.Column(db.String(220))
    property_type = db.Column(db.String(40), nullable=False)
    bhk = db.Column(db.String(20))
    rent = db.Column(db.Integer, nullable=False)
    # Nullable on purpose: imported listings publish only what the source states.
    deposit = db.Column(db.Integer)
    brokerage = db.Column(db.Integer)
    maintenance = db.Column(db.Integer)
    furnishing = db.Column(db.String(30))
    area_sqft = db.Column(db.Integer)
    floor = db.Column(db.String(40))
    amenities = db.Column(db.JSON, default=list)
    images = db.Column(db.JSON, default=list)
    rules = db.Column(db.JSON, default=list)
    available_from = db.Column(db.String(40))
    is_available = db.Column(db.Boolean)
    status = db.Column(db.String(20), default="pending")  # pending | approved | rejected
    rejection_note = db.Column(db.String(300))
    is_demo = db.Column(db.Boolean, default=True)
    lat = db.Column(db.Float)
    lng = db.Column(db.Float)
    owner_verified = db.Column(db.Boolean, default=False)
    docs_verified = db.Column(db.Boolean, default=False)
    last_confirmed = db.Column(db.String(40))
    rating = db.Column(db.Float, default=0)
    reviews_count = db.Column(db.Integer, default=0)
    views = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # External-source provenance. Null for listings created on RentIndore.
    source_website = db.Column(db.String(60))
    source_url = db.Column(db.String(400))
    source_listing_id = db.Column(db.String(80), index=True)
    source_claimed_verified = db.Column(db.Boolean, default=False)
    verification_status = db.Column(db.String(20), default="pending")  # pending | verified | rejected
    sharing_options = db.Column(db.JSON, default=list)
    gender = db.Column(db.String(20))
    food_included = db.Column(db.Boolean)
    photo_status = db.Column(db.String(30))  # none | unreachable | imported
    photo_permission = db.Column(db.String(20))  # pending | authorised
    locality_area = db.Column(db.String(80))
    coords_verified = db.Column(db.Boolean, default=False)
    imported_at = db.Column(db.DateTime)

    favorites = db.relationship("Favorite", backref="property", cascade="all, delete-orphan")
    visits = db.relationship("VisitRequest", backref="property", cascade="all, delete-orphan")

    @property
    def bhk_label(self):
        if self.bhk:
            return f"{self.bhk} BHK"
        return self.property_type

    def to_card(self, match=None):
        images = self.images or []
        source = None
        if self.source_website:
            source = {
                "website": self.source_website,
                "url": self.source_url,
                "claimedVerified": bool(self.source_claimed_verified),
            }
        data = {
            "id": self.id,
            "title": self.title,
            "locality": self.locality,
            "localityArea": self.locality_area,
            "address": self.address,
            "propertyType": self.property_type,
            "bhk": self.bhk,
            "bhkLabel": self.bhk_label,
            "rent": self.rent,
            "deposit": self.deposit,
            "brokerage": self.brokerage,
            "maintenance": self.maintenance,
            "furnishing": self.furnishing,
            "areaSqft": self.area_sqft,
            "amenities": self.amenities or [],
            "images": images,
            "image": images[0] if images else PLACEHOLDER_IMAGE,
            "hasPhotos": bool(images),
            "rating": self.rating,
            "reviewsCount": self.reviews_count,
            "availableFrom": self.available_from,
            "isAvailable": self.is_available,
            "availabilityKnown": self.is_available is not None,
            "status": self.status,
            "rejectionNote": self.rejection_note,
            "isDemo": self.is_demo,
            "external": bool(self.source_website),
            "source": source,
            "verificationStatus": self.verification_status or "pending",
            "sharingOptions": self.sharing_options or [],
            "gender": self.gender,
            "foodIncluded": self.food_included,
            "photoStatus": self.photo_status,
            "photoPermission": self.photo_permission,
            "ownerVerified": self.owner_verified,
            "docsVerified": self.docs_verified,
            "lat": self.lat,
            "lng": self.lng,
            "coordsVerified": bool(self.coords_verified),
            "views": self.views,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }
        if match:
            data["match"] = match
        return data

    def to_detail(self):
        data = self.to_card()
        data.update(
            {
                "description": self.description,
                "rules": self.rules or [],
                "floor": self.floor,
                "lastConfirmed": self.last_confirmed,
                # External listings have no owner contact: the source page is the only route.
                "owner": self.owner.public_dict() if self.owner and not self.source_website else None,
            }
        )
        return data


class Favorite(db.Model):
    __tablename__ = "favorites"
    __table_args__ = (db.UniqueConstraint("user_id", "property_id", name="uq_fav"),)

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    property_id = db.Column(db.Integer, db.ForeignKey("properties.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class VisitRequest(db.Model):
    __tablename__ = "visit_requests"

    id = db.Column(db.Integer, primary_key=True)
    property_id = db.Column(db.Integer, db.ForeignKey("properties.id"), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    preferred_date = db.Column(db.String(30), nullable=False)
    preferred_time = db.Column(db.String(30), nullable=False)
    message = db.Column(db.String(500))
    status = db.Column(db.String(20), default="pending")
    alternative_date = db.Column(db.String(30))
    alternative_time = db.Column(db.String(30))
    owner_note = db.Column(db.String(400))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = db.relationship("User", foreign_keys=[customer_id])

    def to_dict(self):
        return {
            "id": self.id,
            "propertyId": self.property_id,
            "propertyTitle": self.property.title if self.property else None,
            "propertyImage": (self.property.images or [None])[0] if self.property else None,
            "locality": self.property.locality if self.property else None,
            "rent": self.property.rent if self.property else None,
            "customerId": self.customer_id,
            "customerName": self.customer.name if self.customer else None,
            "customerPhone": self.customer.phone if self.customer else None,
            "customerEmail": self.customer.email if self.customer else None,
            "preferredDate": self.preferred_date,
            "preferredTime": self.preferred_time,
            "message": self.message,
            "status": self.status,
            "alternativeDate": self.alternative_date,
            "alternativeTime": self.alternative_time,
            "ownerNote": self.owner_note,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class Inquiry(db.Model):
    __tablename__ = "inquiries"

    id = db.Column(db.Integer, primary_key=True)
    property_id = db.Column(db.Integer, db.ForeignKey("properties.id"), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    message = db.Column(db.String(800), nullable=False)
    status = db.Column(db.String(20), default="new")
    reply = db.Column(db.String(800))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    property = db.relationship("Property")
    customer = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "propertyId": self.property_id,
            "propertyTitle": self.property.title if self.property else None,
            "customerName": self.customer.name if self.customer else None,
            "customerEmail": self.customer.email if self.customer else None,
            "customerPhone": self.customer.phone if self.customer else None,
            "message": self.message,
            "status": self.status,
            "reply": self.reply,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    title = db.Column(db.String(160), nullable=False)
    body = db.Column(db.String(400))
    kind = db.Column(db.String(30), default="info")
    link = db.Column(db.String(200))
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "body": self.body,
            "kind": self.kind,
            "link": self.link,
            "isRead": self.is_read,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class Report(db.Model):
    __tablename__ = "reports"

    id = db.Column(db.Integer, primary_key=True)
    property_id = db.Column(db.Integer, db.ForeignKey("properties.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    reason = db.Column(db.String(80), nullable=False)
    details = db.Column(db.String(600))
    status = db.Column(db.String(20), default="open")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    property = db.relationship("Property")
    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "propertyId": self.property_id,
            "propertyTitle": self.property.title if self.property else None,
            "locality": self.property.locality if self.property else None,
            "reportedBy": self.user.name if self.user else None,
            "reason": self.reason,
            "details": self.details,
            "status": self.status,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


class ImportBatch(db.Model):
    """One run of the external-listing importer, kept so admins can audit it."""

    __tablename__ = "import_batches"

    id = db.Column(db.Integer, primary_key=True)
    source = db.Column(db.String(60), nullable=False)
    file_name = db.Column(db.String(160))
    rows_total = db.Column(db.Integer, default=0)
    imported = db.Column(db.Integer, default=0)
    duplicates = db.Column(db.Integer, default=0)
    photos_supplied = db.Column(db.Integer, default=0)
    photos_loaded = db.Column(db.Integer, default=0)
    photos_unreachable = db.Column(db.Integer, default=0)
    missing_photos = db.Column(db.Integer, default=0)
    missing_address = db.Column(db.Integer, default=0)
    needs_geocoding = db.Column(db.Integer, default=0)
    pending_verification = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "source": self.source,
            "fileName": self.file_name,
            "rowsTotal": self.rows_total,
            "imported": self.imported,
            "duplicates": self.duplicates,
            "photosSupplied": self.photos_supplied,
            "photosLoaded": self.photos_loaded,
            "photosUnreachable": self.photos_unreachable,
            "missingPhotos": self.missing_photos,
            "missingAddress": self.missing_address,
            "needsGeocoding": self.needs_geocoding,
            "pendingVerification": self.pending_verification,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
        }


def notify(user_id, title, body, kind="info", link=None):
    db.session.add(Notification(user_id=user_id, title=title, body=body, kind=kind, link=link))
