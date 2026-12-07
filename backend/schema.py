"""Additive schema upgrades for databases created by earlier versions.

`db.create_all()` only creates missing tables, so columns added for the external
listing import are applied here with ALTER TABLE. SQLite is the only supported
database, so PRAGMA table_info is available.
"""

from sqlalchemy import text

from .models import db

PROPERTY_COLUMNS = {
    "source_website": "VARCHAR(60)",
    "source_url": "VARCHAR(400)",
    "source_listing_id": "VARCHAR(80)",
    "source_claimed_verified": "BOOLEAN DEFAULT 0",
    "verification_status": "VARCHAR(20) DEFAULT 'pending'",
    "sharing_options": "JSON",
    "gender": "VARCHAR(20)",
    "food_included": "BOOLEAN",
    "photo_status": "VARCHAR(30)",
    "photo_permission": "VARCHAR(20)",
    "locality_area": "VARCHAR(80)",
    "coords_verified": "BOOLEAN DEFAULT 0",
    "imported_at": "DATETIME",
}


def ensure_schema():
    existing = {row[1] for row in db.session.execute(text("PRAGMA table_info(properties)"))}
    for name, ddl in PROPERTY_COLUMNS.items():
        if name not in existing:
            db.session.execute(text(f"ALTER TABLE properties ADD COLUMN {name} {ddl}"))

    db.session.execute(
        text(
            "CREATE UNIQUE INDEX IF NOT EXISTS uq_properties_source_listing_id "
            "ON properties (source_listing_id)"
        )
    )
    # Listings approved before this field existed keep their verified state.
    db.session.execute(
        text(
            "UPDATE properties SET verification_status = 'verified' "
            "WHERE owner_verified = 1 AND source_website IS NULL "
            "AND (verification_status IS NULL OR verification_status = 'pending')"
        )
    )
    db.session.commit()
