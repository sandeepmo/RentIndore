"""Smart Living Match — a transparent, weighted scoring engine.

Weights (sum = 100):
  budget 25 · location/commute 25 · amenities 20 · type 15 · furnishing 10 · availability 5
"""

from math import asin, cos, radians, sin, sqrt

from .data import LANDMARK_MAP, LOCALITY_MAP

WEIGHTS = {
    "budget": 25,
    "location": 25,
    "amenities": 20,
    "type": 15,
    "furnishing": 10,
    "availability": 5,
}

TYPE_ALIASES = {
    "PG": ["PG", "Hostel", "Single Room"],
    "Hostel": ["Hostel", "PG"],
    "Single Room": ["Single Room", "PG", "Shared Flat"],
    "Shared Flat": ["Shared Flat", "PG", "2 BHK", "3 BHK"],
    "1 BHK": ["1 BHK", "2 BHK"],
    "2 BHK": ["2 BHK", "3 BHK", "1 BHK"],
    "Independent House": ["Independent House", "2 BHK", "3 BHK"],
}


def haversine_km(lat1, lng1, lat2, lng2):
    r = 6371.0
    dlat, dlng = radians(lat2 - lat1), radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return 2 * r * asin(sqrt(a))


def commute_estimate(prop, landmark_name):
    """A clearly labelled DEMO estimate, not live routing data.

    Straight-line distance × 1.32 road factor, at an assumed 22 km/h city
    average, plus 2 minutes of buffer.
    """
    landmark = LANDMARK_MAP.get(landmark_name)
    if not landmark or prop.get("lat") is None or prop.get("lng") is None:
        return None
    km = haversine_km(prop["lat"], prop["lng"], landmark["lat"], landmark["lng"]) * 1.32
    minutes = round(km / 22 * 60 + 2)
    return {"km": round(km, 1), "minutes": max(minutes, 3), "label": f"~{max(minutes, 3)} min (demo)"}


def _clamp(v, lo=0.0, hi=1.0):
    return max(lo, min(hi, v))


def score_property(prop, prefs):
    """Return a 0–100 score with a per-criterion breakdown and human reasons."""
    rent = prop.get("rent") or 0
    bmin = prefs.get("budgetMin")
    bmax = prefs.get("budgetMax")
    breakdown = {}
    reasons = []
    warnings = []

    # --- Budget (25) -------------------------------------------------------
    if bmax:
        if rent <= bmax:
            floor = bmin or 0
            if rent >= floor:
                budget_score = 1.0
                reasons.append(f"Fits your ₹{bmax:,} budget")
            else:
                # Below budget is good, not bad — small penalty only if far below
                gap = (floor - rent) / max(floor, 1)
                budget_score = _clamp(1 - gap * 0.35)
                reasons.append(f"Comfortably under your ₹{floor:,} floor")
        else:
            over = (rent - bmax) / max(bmax, 1)
            budget_score = _clamp(1 - over * 1.8)
            if over <= 0.12:
                reasons.append(f"Just ₹{rent - bmax:,} above your budget")
            else:
                warnings.append(f"₹{rent - bmax:,} over your monthly budget")
    else:
        budget_score = 0.75

    deposit = prop.get("deposit") or 0
    dmax = prefs.get("depositMax")
    if dmax and deposit > dmax:
        over = (deposit - dmax) / max(dmax, 1)
        budget_score *= _clamp(1 - over * 0.6, 0.3, 1)
        warnings.append(f"Deposit ₹{deposit:,} is above your ₹{dmax:,} limit")
    breakdown["budget"] = round(budget_score * WEIGHTS["budget"], 1)

    # --- Location / commute (25) ------------------------------------------
    preferred = prefs.get("localities") or []
    locality = prop.get("locality")
    if preferred:
        if locality in preferred:
            loc_score = 1.0
            reasons.append(f"In {locality}, one of your preferred areas")
        elif locality in LOCALITY_MAP and any(
            haversine_km(
                LOCALITY_MAP[locality]["lat"], LOCALITY_MAP[locality]["lng"],
                LOCALITY_MAP[p]["lat"], LOCALITY_MAP[p]["lng"],
            ) < 4
            for p in preferred if p in LOCALITY_MAP
        ):
            loc_score = 0.72
            reasons.append(f"{locality} is right next to your preferred areas")
        else:
            loc_score = 0.32
            warnings.append(f"{locality} is outside your preferred localities")
    else:
        loc_score = 0.7

    commute = commute_estimate(prop, prefs.get("landmark"))
    if commute and prefs.get("maxCommute"):
        allowed = prefs["maxCommute"]
        if commute["minutes"] <= allowed:
            commute_score = 1.0
            reasons.append(f"~{commute['minutes']} min demo commute to {prefs['landmark']}")
        else:
            over = (commute["minutes"] - allowed) / max(allowed, 1)
            commute_score = _clamp(1 - over * 1.4)
            warnings.append(f"~{commute['minutes']} min demo commute — over your {allowed} min limit")
        loc_score = loc_score * 0.65 + commute_score * 0.35
    breakdown["location"] = round(loc_score * WEIGHTS["location"], 1)

    # --- Amenities (20) ----------------------------------------------------
    wanted = prefs.get("amenities") or []
    have = set(prop.get("amenities") or [])
    if wanted:
        matched = [a for a in wanted if a in have]
        amenity_score = len(matched) / len(wanted)
        if matched:
            from .data import AMENITY_LABELS

            labels = [AMENITY_LABELS.get(a, a) for a in matched]
            reasons.append("Includes " + ", ".join(labels[:3]) + ("…" if len(labels) > 3 else ""))
        missing = [a for a in wanted if a not in have]
        if missing:
            from .data import AMENITY_LABELS

            warnings.append("Missing " + ", ".join(AMENITY_LABELS.get(a, a) for a in missing[:2]))
    else:
        amenity_score = 0.8
    breakdown["amenities"] = round(amenity_score * WEIGHTS["amenities"], 1)

    # --- Type (15) ---------------------------------------------------------
    types = prefs.get("types") or []
    ptype = prop.get("propertyType") or prop.get("property_type")
    if types:
        if ptype in types:
            type_score = 1.0
        elif any(ptype in TYPE_ALIASES.get(t, []) for t in types):
            type_score = 0.62
            reasons.append(f"{ptype} is a close alternative to what you picked")
        else:
            type_score = 0.2
    else:
        type_score = 0.8
    breakdown["type"] = round(type_score * WEIGHTS["type"], 1)

    # --- Furnishing (10) ---------------------------------------------------
    wants_furnished = "furnished" in wanted or prefs.get("furnishing") == "Furnished"
    furnishing = prop.get("furnishing") or "Unfurnished"
    if wants_furnished:
        furn_score = {"Furnished": 1.0, "Semi-Furnished": 0.72, "Unfurnished": 0.28}.get(furnishing, 0.4)
        if furnishing == "Furnished":
            reasons.append("Fully furnished — move in with just your bag")
    else:
        furn_score = {"Furnished": 0.9, "Semi-Furnished": 1.0, "Unfurnished": 0.85}.get(furnishing, 0.7)
    breakdown["furnishing"] = round(furn_score * WEIGHTS["furnishing"], 1)

    # --- Availability (5) --------------------------------------------------
    is_available = prop.get("isAvailable", prop.get("is_available"))
    if is_available is None:
        avail_score = 0.5
        warnings.append("Availability not confirmed by the source")
    elif is_available:
        avail_score = 1.0
    else:
        avail_score = 0.0
        warnings.append("Currently marked unavailable")
    breakdown["availability"] = round(avail_score * WEIGHTS["availability"], 1)

    total = round(sum(breakdown.values()))
    total = max(0, min(100, total))

    return {
        "score": total,
        "breakdown": breakdown,
        "reasons": reasons[:4],
        "warnings": warnings[:3],
        "commute": commute,
        "label": _label(total),
    }


def _label(score):
    if score >= 90:
        return "Exceptional match"
    if score >= 80:
        return "Excellent match"
    if score >= 70:
        return "Strong match"
    if score >= 55:
        return "Worth a look"
    return "Partial match"
