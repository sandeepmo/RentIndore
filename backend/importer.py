"""Import external rental listings into the RentIndore database.

The supplied extract is a public category-page capture. Every imported record
keeps its source attribution, is marked as pending verification, and stores any
field the source does not publish as NULL rather than guessing it. Photos are
only attached when the supplied URL actually serves an image; otherwise the
listing uses the neutral placeholder.
"""

import csv
import hashlib
import io
import re
import secrets
from datetime import datetime
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from .data import LOCALITY_GROUPS, LOCALITY_MAP, SHARING_OPTIONS
from .models import ImportBatch, Property, User, db

CSV_PATH = Path(__file__).resolve().parent / "seed_data" / "roomniva_listings.csv"
SOURCE_OWNER_EMAIL = "imports@rentindore.in"
PHOTO_TIMEOUT = 8
USER_AGENT = "RentIndore/1.0 (listing import photo check)"

TYPE_MAP = {
    "pg": "PG",
    "hostel": "Hostel",
    "co-living": "Co-living",
    "coliving": "Co-living",
    "single room": "Single Room",
    "shared flat": "Shared Flat",
    "1 bhk": "1 BHK",
    "2 bhk": "2 BHK",
    "independent house": "Independent House",
}


# ---------------------------------------------------------------------------
# Reading the extract
# ---------------------------------------------------------------------------


def _read_rows(path):
    text = path.read_text(encoding="utf-8-sig")
    lines = [line for line in text.splitlines() if line.strip()]
    if not lines:
        return []

    if lines[0].lstrip().startswith("|"):
        split = lambda line: [cell.strip() for cell in line.strip().strip("|").split("|")]
        header = split(lines[0])
        body = [line for line in lines[1:] if not re.fullmatch(r"[|\-\s:]+", line)]
        return [dict(zip(header, split(line))) for line in body]

    return list(csv.DictReader(io.StringIO(text)))


def _clean(value):
    value = (value or "").strip()
    return value or None


def _int(value):
    try:
        return int(float(str(value).replace(",", "").strip()))
    except (TypeError, ValueError):
        return None


def _inr(value):
    return f"₹{int(value or 0):,}"


# ---------------------------------------------------------------------------
# Field mapping
# ---------------------------------------------------------------------------


def _property_type(value):
    return TYPE_MAP.get((value or "").strip().lower(), _clean(value))


def _sharing(value):
    text = (value or "").lower()
    found = []
    for option in SHARING_OPTIONS:
        token = "4" if option.startswith("4") else option.lower()
        if token in text:
            found.append(option)
    return found


def _gender(title):
    text = title.lower()
    boys = bool(re.search(r"\bboys?\b|\bgents?\b|\bmale\b", text))
    girls = bool(re.search(r"\bgirls?\b|\bladies\b|\bwom[ae]n\b|\bfemale\b", text))
    if boys and girls:
        return "Co-ed"
    if boys:
        return "Boys"
    if girls:
        return "Girls"
    return None


def _food(title):
    """Only a claim the listing name itself makes; never assumed."""
    return True if re.search(r"\bmess\b|\bfood\b|\bmeals?\b", title.lower()) else None


def _external_id(url):
    match = re.search(r"(PG-\d+)", url or "")
    return match.group(1) if match else None


def _dedupe_key(row):
    """Stable identifier so a re-import updates nothing and creates no copies."""
    listing_url = _clean(row.get("roomniva_listing_url")) or ""
    external = _external_id(listing_url)
    if external:
        return external
    parts = "|".join(
        [
            (_clean(row.get("property_name")) or "").lower(),
            (_clean(row.get("locality_as_listed")) or "").lower(),
            str(_int(row.get("listed_monthly_rent_inr")) or ""),
        ]
    )
    return "sha1:" + hashlib.sha1(parts.encode("utf-8")).hexdigest()


def _photo_serves_image(url):
    try:
        request = Request(url, headers={"User-Agent": USER_AGENT})
        with urlopen(request, timeout=PHOTO_TIMEOUT) as response:
            return 200 <= response.status < 300 and (
                response.headers.get("Content-Type") or ""
            ).startswith("image/")
    except (HTTPError, URLError, OSError, ValueError):
        return False


def _description(title, locality, rent, source):
    return (
        f"Listed on {source} as “{title}” in {locality}, Indore, at "
        f"{_inr(rent)}/month as published by the source. "
        "RentIndore has not verified this listing: deposit, amenities, sharing, "
        "gender preference, furnishing and availability are not confirmed. "
        "Confirm every detail with the owner before paying anything."
    )


def _build_property(row, owner, photo_cache):
    source = _clean(row.get("source_website")) or "External source"
    title = _clean(row.get("property_name")) or "Untitled listing"
    locality = _clean(row.get("locality_as_listed")) or "Indore"
    rent = _int(row.get("listed_monthly_rent_inr")) or 0

    photo_url = _clean(row.get("photo_url_1")) or _clean(row.get("image_url"))
    if photo_url and photo_url not in photo_cache:
        photo_cache[photo_url] = _photo_serves_image(photo_url)
    reachable = bool(photo_url) and photo_cache[photo_url]

    area = LOCALITY_GROUPS.get(locality.lower())
    location = LOCALITY_MAP.get(area) if area else None
    listing_url = _clean(row.get("roomniva_listing_url")) or _clean(row.get("source_page_url"))

    prop = Property(
        owner_id=owner.id,
        title=title[:180],
        description=_description(title, locality, rent, source),
        locality=locality[:80],
        locality_area=area,
        address=_clean(row.get("full_address")),
        property_type=_property_type(row.get("property_type")),
        bhk=None,
        rent=rent,
        deposit=None,
        brokerage=None,
        maintenance=None,
        furnishing=None,
        area_sqft=None,
        floor=None,
        amenities=[],
        images=[photo_url] if reachable else [],
        rules=[],
        available_from=None,
        is_available=None,
        status="approved",
        is_demo=False,
        lat=location["lat"] if location else None,
        lng=location["lng"] if location else None,
        coords_verified=False,
        owner_verified=False,
        docs_verified=False,
        verification_status="pending",
        source_website=source,
        source_url=listing_url,
        source_claimed_verified="yes" in (row.get("source_claimed_verified") or "").lower(),
        sharing_options=_sharing(row.get("sharing_options_as_listed")),
        gender=_gender(title),
        food_included=_food(title),
        photo_status="imported" if reachable else ("unreachable" if photo_url else "none"),
        photo_permission="pending" if photo_url else None,
        last_confirmed=None,
        rating=0,
        reviews_count=0,
        views=0,
        imported_at=datetime.utcnow(),
    )
    return prop, bool(photo_url), reachable


def _source_owner():
    """A single system account so imported listings never imply a real owner."""
    owner = User.query.filter_by(email=SOURCE_OWNER_EMAIL).first()
    if owner:
        return owner
    owner = User(
        name="External listings",
        email=SOURCE_OWNER_EMAIL,
        role="owner",
        city="Indore",
        bio="System account for listings imported from external sources. No contact details are published.",
        avatar_tone="navy",
        owner_verified=False,
        documents_verified=False,
    )
    owner.set_password(secrets.token_urlsafe(32))
    db.session.add(owner)
    db.session.flush()
    return owner


# ---------------------------------------------------------------------------
# Import
# ---------------------------------------------------------------------------


def run_import(path=None, archive_demo=True):
    path = Path(path or CSV_PATH)
    rows = _read_rows(path)
    owner = _source_owner()

    known = {
        row[0]
        for row in db.session.query(Property.source_listing_id)
        .filter(Property.source_listing_id.isnot(None))
        .all()
    }

    photo_cache = {}
    counts = {
        "imported": 0,
        "duplicates": 0,
        "photos_supplied": 0,
        "photos_loaded": 0,
        "photos_unreachable": 0,
        "missing_photos": 0,
        "missing_address": 0,
        "needs_geocoding": 0,
    }

    for row in rows:
        key = _dedupe_key(row)
        if key in known:
            counts["duplicates"] += 1
            continue

        prop, has_photo_url, reachable = _build_property(row, owner, photo_cache)
        prop.source_listing_id = key
        db.session.add(prop)
        known.add(key)
        counts["imported"] += 1

        if has_photo_url:
            counts["photos_supplied"] += 1
            counts["photos_loaded" if reachable else "photos_unreachable"] += 1
        else:
            counts["missing_photos"] += 1
        if not prop.address:
            counts["missing_address"] += 1
        if prop.lat is None or prop.lng is None:
            counts["needs_geocoding"] += 1

    if archive_demo:
        # Kept, not deleted: favourites, inquiries and visits still reference them.
        Property.query.filter(Property.is_demo.is_(True), Property.status != "archived").update(
            {"status": "archived"}, synchronize_session=False
        )

    batch = ImportBatch(
        source="RoomNiva",
        file_name=path.name,
        rows_total=len(rows),
        imported=counts["imported"],
        duplicates=counts["duplicates"],
        photos_supplied=counts["photos_supplied"],
        photos_loaded=counts["photos_loaded"],
        photos_unreachable=counts["photos_unreachable"],
        missing_photos=counts["missing_photos"],
        missing_address=counts["missing_address"],
        needs_geocoding=counts["needs_geocoding"],
        pending_verification=counts["imported"],
    )
    db.session.add(batch)
    db.session.commit()
    return batch.to_dict()


def seed_import_if_needed():
    if ImportBatch.query.first() or not CSV_PATH.exists():
        return None
    return run_import()
