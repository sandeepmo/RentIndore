"""RentIndore Concierge — a data-grounded rental assistant.

The assistant deliberately answers from the same demo listings the site serves
instead of calling an external model, so it never invents prices, availability,
verification states or travel times. Every answer is labelled demo data.
"""

import re
import statistics

from flask import Blueprint, jsonify, request

from ..data import AMENITY_LABELS, LANDMARKS, LOCALITIES, LANDMARK_MAP, LOCALITY_MAP
from ..matching import commute_estimate, score_property
from ..models import Property

assistant_bp = Blueprint("assistant", __name__)

MAX_MESSAGE = 500

AMENITY_KEYWORDS = {
    "wifi": ("wifi", "wi-fi", "internet", "broadband"),
    "food": ("food", "mess", "meals", "meal", "khana", "breakfast", "dinner"),
    "parking": ("parking", "car park", "bike parking"),
    "furnished": ("furnished", "furniture"),
    "ac": ("ac", "a/c", "air conditioning", "air-conditioned", "air conditioned"),
    "security": ("security", "guard", "gated"),
    "power-backup": ("power backup", "inverter", "generator"),
    "gym": ("gym", "fitness"),
    "public-transport": ("public transport", "bus stop", "bus"),
    "laundry": ("laundry", "washing machine", "washer"),
    "lift": ("lift", "elevator"),
    "water": ("water", "water supply"),
    "housekeeping": ("housekeeping", "house keeping", "cleaning"),
    "cctv": ("cctv", "camera", "surveillance"),
    "balcony": ("balcony",),
}

LANDMARK_ALIASES = {
    "sgsits": "SGSITS",
    "sgits": "SGSITS",
    "davv": "DAVV Takshashila Campus",
    "takshashila": "DAVV Takshashila Campus",
    "medi-caps": "Medi-Caps University",
    "medicaps": "Medi-Caps University",
    "medi caps": "Medi-Caps University",
    "symbiosis": "Symbiosis University",
    "iim": "IIM Indore",
    "iim indore": "IIM Indore",
    "infosys": "Infosys Campus",
    "crystal it": "Crystal IT Park",
    "brilliant": "Brilliant Convention Centre",
    "bombay hospital": "Bombay Hospital",
    "railway station": "Indore Railway Station",
    "airport": "Devi Ahilyabai Holkar Airport",
}

LOCALITY_ALIASES = {
    "vijaynagar": "Vijay Nagar",
    "scheme78": "Scheme 78",
    "supercorridor": "Super Corridor",
    "mahalaxminagar": "Mahalaxmi Nagar",
    "rajendranagar": "Rajendra Nagar",
    "siliconcity": "Silicon City",
    "bhawar kuan": "Bhawarkua",
    "palasiya": "Palasia",
}

DEFAULT_CHIPS = [
    "PG near SGSITS under ₹10,000",
    "2 BHK in Vijay Nagar",
    "What deposit should I expect?",
    "How do visits work?",
]

CARD_FIELDS = (
    "id",
    "title",
    "locality",
    "rent",
    "deposit",
    "brokerage",
    "maintenance",
    "image",
    "propertyType",
    "bhkLabel",
    "furnishing",
    "amenities",
    "rating",
    "isAvailable",
    "availableFrom",
    "match",
)


# ---------------------------------------------------------------------------
# Small parsing helpers
# ---------------------------------------------------------------------------


def _inr(value):
    return f"₹{int(value or 0):,}"


def _normalize(text):
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _has(text, *words):
    """Whole-word/phrase match so 'rau' does not hit 'around' and 'ac' not 'place'."""
    return any(
        re.search(rf"(?<![a-z]){re.escape(word)}(?![a-z])", text) for word in words
    )


def _approved():
    return Property.query.filter(Property.status == "approved").all()


def _available(props=None):
    """Not marked rented. Unknown availability (external listings) still counts."""
    return [p for p in (props if props is not None else _approved()) if p.is_available is not False]


def _extract_budget(text):
    clean = text.replace(",", "")
    match = re.search(r"(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)\s*(k|thousand)?", clean)
    if match:
        value = float(match.group(1)) * (1000 if match.group(2) else 1)
        if 1500 <= value <= 500000:
            return int(value)
    match = re.search(r"\b(\d+(?:\.\d+)?)\s*(k|thousand)\b", clean)
    if match:
        value = float(match.group(1)) * 1000
        if 1500 <= value <= 500000:
            return int(value)
    match = re.search(
        r"\b(?:under|below|upto|up to|max|maximum|budget|around|about|within|less than)\s*(\d{4,6})\b",
        clean,
    )
    if match:
        value = int(match.group(1))
        if 1500 <= value <= 500000:
            return int(value)
    match = re.search(r"\b(\d{4,6})\b", clean)
    if match:
        value = int(match.group(1))
        if 3000 <= value <= 200000:
            return int(value)
    return None


def _extract_commute(text):
    match = re.search(r"(\d{1,2})\s*(?:min|mins|minute|minutes)", text)
    if match:
        value = int(match.group(1))
        if 3 <= value <= 90:
            return value
    return None


def _match_localities(text):
    found = []
    aliases = {loc["name"].lower(): loc["name"] for loc in LOCALITIES}
    for name, value in list(aliases.items()) + list(LOCALITY_ALIASES.items()):
        if _has(text, name) and value not in found:
            found.append(value)
    return found


def _match_landmark(text):
    for alias, name in sorted(LANDMARK_ALIASES.items(), key=lambda kv: -len(kv[0])):
        if _has(text, alias):
            return name
    for landmark in LANDMARKS:
        if _has(text, landmark["name"].lower()):
            return landmark["name"]
    return None


def _match_types(text):
    types = []
    if _has(text, "pg", "pgs", "paying guest"):
        types.append("PG")
    if _has(text, "hostel", "hostels"):
        types.append("Hostel")
    if _has(text, "single room", "private room", "1 room", "one room"):
        types.append("Single Room")
    if _has(text, "shared flat", "shared apartment", "flatmate", "flatmates"):
        types.append("Shared Flat")
    if _has(text, "1 bhk", "1bhk", "one bhk"):
        types.append("1 BHK")
    if _has(text, "2 bhk", "2bhk", "two bhk"):
        types.append("2 BHK")
    if _has(text, "independent house", "independent home", "villa"):
        types.append("Independent House")
    if not types and _has(text, "flat", "flats", "apartment", "apartments"):
        types.extend(["1 BHK", "2 BHK", "Shared Flat"])
    if not types and _has(text, "house", "houses"):
        types.append("Independent House")
    if not types and _has(text, "room", "rooms"):
        types.extend(["Single Room", "PG"])
    return list(dict.fromkeys(types))


def _match_amenities(text):
    found = []
    for key, words in AMENITY_KEYWORDS.items():
        if _has(text, *words):
            found.append(key)
    return found


def _parse_prefs(message):
    text = _normalize(message)
    prefs = {}
    budget = _extract_budget(text)
    if budget:
        prefs["budgetMax"] = budget

    localities = _match_localities(text)
    landmark = _match_landmark(text)
    if landmark:
        prefs["landmark"] = landmark
        area = LANDMARK_MAP[landmark].get("area")
        if area in LOCALITY_MAP and area not in localities:
            localities.append(area)
    if localities:
        prefs["localities"] = localities

    types = _match_types(text)
    if types:
        prefs["types"] = types

    amenities = _match_amenities(text)
    if amenities:
        prefs["amenities"] = amenities
    if "furnished" in amenities:
        prefs["furnishing"] = "Furnished"

    if landmark:
        prefs["maxCommute"] = _extract_commute(text) or 20

    deposit = re.search(r"(?:deposit|security)\D{0,14}(\d{4,6})", text)
    if deposit:
        prefs["depositMax"] = int(deposit.group(1))

    return prefs


def _has_prefs(prefs):
    return any(prefs.get(key) for key in ("budgetMax", "localities", "types", "amenities", "landmark"))


def _merge_history(prefs, message, history):
    text = _normalize(message)
    previous = [
        _normalize(item.get("text", ""))
        for item in (history or [])
        if isinstance(item, dict) and item.get("role") == "user" and item.get("text")
    ][-4:][::-1]

    if _has(text, "cheaper", "lower budget", "less expensive", "cheapest"):
        prefs["_cheapest"] = True
        for old in previous:
            old_budget = _extract_budget(old)
            if old_budget:
                prefs["budgetMax"] = int(old_budget * 0.8)
                break

    for old in previous:
        old_prefs = _parse_prefs(old)
        for key in ("budgetMax", "landmark", "maxCommute"):
            if not prefs.get(key) and old_prefs.get(key):
                prefs[key] = old_prefs[key]
        for key in ("localities", "types", "amenities"):
            if not prefs.get(key) and old_prefs.get(key):
                prefs[key] = old_prefs[key]
        if _has_prefs(prefs):
            break
    return prefs


def _understood(prefs):
    items = []
    if prefs.get("budgetMax"):
        items.append({"label": "Budget", "value": f"up to {_inr(prefs['budgetMax'])}/mo"})
    if prefs.get("localities"):
        items.append({"label": "Area", "value": ", ".join(prefs["localities"])})
    if prefs.get("types"):
        items.append({"label": "Type", "value": ", ".join(prefs["types"])})
    if prefs.get("amenities"):
        labels = [AMENITY_LABELS.get(a, a) for a in prefs["amenities"]]
        items.append({"label": "Must-have", "value": ", ".join(labels)})
    if prefs.get("landmark"):
        items.append({"label": "Near", "value": prefs["landmark"]})
    if prefs.get("maxCommute"):
        items.append({"label": "Commute", "value": f"under {prefs['maxCommute']} min (demo)"})
    return items


def _trim(card):
    return {key: card.get(key) for key in CARD_FIELDS if key in card}


def _type_phrase(prefs):
    types = prefs.get("types") or []
    if types == ["PG"]:
        return "PGs"
    if types == ["Hostel"]:
        return "hostels"
    if types:
        return " / ".join(types) + " listings"
    return "homes"


def _scope(prefs):
    locality = (prefs.get("localities") or [None])[0]
    label = _type_phrase(prefs)
    if locality:
        return f"{label} in {locality}"
    return label


def _count_phrase(count, prefs):
    locality = (prefs.get("localities") or [None])[0]
    label = _type_phrase(prefs)
    if count == 1:
        if label.endswith("listings"):
            label = label[: -len("listings")] + "listing"
        elif label.endswith("s") and not label.endswith("ss"):
            label = label[:-1]
    if locality:
        label = f"{label} in {locality}"
    return f"**1** approved {label}" if count == 1 else f"**{count}** approved {label}"


def _and_list(items):
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " and " + items[-1]


# ---------------------------------------------------------------------------
# Selection
# ---------------------------------------------------------------------------


def _select(prefs, props=None):
    """Return (cards, exact_count, relaxed_labels) ranked by Smart Match."""
    props = props if props is not None else _approved()
    pool = props
    if prefs.get("budgetMax"):
        pool = [p for p in pool if p.rent <= prefs["budgetMax"] * 1.35]

    stages = [pool]
    if prefs.get("localities"):
        pool = [p for p in pool if p.locality in prefs["localities"]]
        stages.append(pool)
    if prefs.get("types"):
        pool = [p for p in pool if p.property_type in prefs["types"]]
        stages.append(pool)
    if prefs.get("amenities"):
        wanted = set(prefs["amenities"])
        pool = [p for p in pool if wanted.issubset(set(p.amenities or []))]
        stages.append(pool)

    exact = len(pool)
    if prefs.get("_cheapest"):
        best = next((stage for stage in reversed(stages) if stage), [])
    else:
        best = next((stage for stage in reversed(stages) if len(stage) >= 3), max(stages, key=len))

    relaxed = []
    if best is not stages[-1]:
        if prefs.get("amenities") and any(
            not set(prefs["amenities"]).issubset(set(p.amenities or [])) for p in best
        ):
            relaxed.append("must-have amenities")
        if prefs.get("types") and any(p.property_type not in prefs["types"] for p in best):
            relaxed.append("property type")
        if prefs.get("localities") and any(p.locality not in prefs["localities"] for p in best):
            relaxed.append("area")

    meaningful = _has_prefs(prefs)
    scored = []
    for prop in best:
        card = prop.to_card()
        result = score_property(card, prefs) if meaningful else None
        scored.append((prop, card, result))

    if prefs.get("_cheapest"):
        scored.sort(key=lambda row: (not row[0].is_available, row[0].rent))
    elif meaningful:
        scored.sort(key=lambda row: (-(row[2]["score"] if row[2] else 0), not row[0].is_available, row[0].rent))
    else:
        scored.sort(key=lambda row: (not row[0].is_available, -(row[0].rating or 0), row[0].rent))

    cards = []
    for prop, card, result in scored[:3]:
        if result:
            card["match"] = result
        cards.append(_trim(card))
    return cards, exact, relaxed


# ---------------------------------------------------------------------------
# Intent
# ---------------------------------------------------------------------------


def _detect_intent(text, prefs):
    if _has(text, "thanks", "thank you", "thx"):
        return "thanks"
    if re.match(r"^(hi|hello|hey|namaste|good morning|good evening)\b", text) and not _has_prefs(prefs):
        return "greeting"
    if _has(text, "what can you do", "how can you help", "who are you", "what do you do", "are you human"):
        return "help"
    if _has(text, "deposit", "security amount", "advance amount", "token amount"):
        return "deposit"
    if _has(text, "brokerage", "broker fee", "broker charge", "commission"):
        return "brokerage"
    if _has(text, "commute", "distance", "how far", "travel time", "minutes to"):
        return "commute"
    if _has(text, "visit", "visits", "visiting", "site visit", "tour", "schedule a", "see the flat", "see the home"):
        return "visit"
    if _has(text, "compare", "comparison", "difference between", "side by side"):
        return "compare"
    if _has(text, "safe", "safety", "scam", "fraud", "verify", "verified", "trust", "genuine"):
        return "safety"
    if _has(text, "move-in", "move in cost", "total cost", "upfront", "one-time", "one time", "calculator", "how much to move"):
        return "cost"
    if _has(text, "login", "log in", "sign in", "sign up", "register", "account", "password"):
        return "account"
    if _has(text, "which area", "which locality", "areas", "localities", "neighbourhood", "neighborhood", "where should i live"):
        return "localities"
    if _has(text, "available", "availability", "vacant", "move in"):
        return "find" if _has_prefs(prefs) else "availability"
    if _has(text, "rent", "price", "how much", "cost", "budget") and _has_prefs(prefs):
        return "rent"
    if _has_prefs(prefs):
        return "find"
    if _has(text, "find", "show", "looking for", "need a", "need an", "recommend", "suggest", "options", "homes", "flat", "pg", "room"):
        return "find"
    return "fallback"


# ---------------------------------------------------------------------------
# Replies
# ---------------------------------------------------------------------------


def _reply_find(prefs, props):
    cards, exact, relaxed = _select(prefs, props)
    understood = _understood(prefs)
    meaningful = _has_prefs(prefs)

    if not props:
        return {
            "reply": "There are no approved listings on RentIndore right now. Please check back shortly.",
            "cards": [],
            "chips": DEFAULT_CHIPS,
            "understood": [],
            "links": [],
        }

    if not cards:
        cheapest = min(props, key=lambda p: p.rent)
        return {
            "reply": (
                f"I couldn't find an approved home within that brief. The lowest rent on RentIndore right now is "
                f"**{_inr(cheapest.rent)}** for {cheapest.title} in {cheapest.locality}.\n\n"
                "Try raising the budget or widening the area and I'll run the search again."
            ),
            "cards": [],
            "chips": ["Show all homes", "What deposit should I expect?", "Which areas are cheapest?"],
            "understood": understood,
            "links": [{"label": "Browse all homes", "to": "/explore"}],
        }

    if not meaningful:
        lines = [
            "Here are three current listings to start with. Tell me your budget and preferred area for a sharper match."
        ]
    elif prefs.get("_cheapest"):
        lines = ["Here are the most affordable approved options I could find."]
    elif exact == 1:
        lines = [
            f"I found {_count_phrase(1, prefs)} that fits every filter. A couple of other options are below too."
        ]
    elif exact > 1:
        lines = [f"I found {_count_phrase(exact, prefs)} that fit your brief."]
    else:
        lines = [f"Nothing matched every filter, so here are the closest approved {_scope(prefs)}."]
        if relaxed:
            lines.append("To give you options, I loosened the " + _and_list(relaxed) + ".")

    top = cards[0]
    if prefs.get("_cheapest"):
        lines.append("The most affordable is **" + top["title"] + "** at " + _inr(top["rent"]) + "/month.")
    elif top.get("match"):
        reasons = top["match"].get("reasons") or []
        if reasons:
            lines.append("My top pick is **" + top["title"] + "** — " + " · ".join(reasons[:2]) + ".")
        else:
            lines.append("My top pick is **" + top["title"] + "** at " + _inr(top["rent"]) + "/month.")
    lines.append("Details come from the listing source and are pending verification — confirm them before paying.")

    chips = ["Show cheaper options", "How do visits work?", "What deposit should I expect?", "Which areas are cheapest?"]
    if prefs.get("localities") and len(prefs["localities"]) == 1:
        chips[0] = f"More options in {prefs['localities'][0]}"

    return {
        "reply": "\n\n".join(lines),
        "cards": cards,
        "chips": chips,
        "understood": understood,
        "links": [{"label": "See all results", "to": "/explore"}],
    }


def _reply_rent(prefs, props):
    pool = _available(props)
    locality = (prefs.get("localities") or [None])[0]
    types = prefs.get("types") or []
    subset = [
        p
        for p in pool
        if (not locality or p.locality == locality) and (not types or p.property_type in types)
    ]
    if not subset:
        subset = pool

    if not subset:
        return _empty_reply()

    rents = sorted(p.rent for p in subset)
    cheapest = min(subset, key=lambda p: p.rent)
    lines = [
        f"Across {len(subset)} current {_scope(prefs)}, rent runs **{_inr(rents[0])}–{_inr(rents[-1])}** per month, "
        f"averaging about **{_inr(round(statistics.mean(rents)))}**."
    ]
    if prefs.get("budgetMax"):
        within = [p for p in subset if p.rent <= prefs["budgetMax"]]
        lines.append(
            f"{len(within)} of them are at or under your {_inr(prefs['budgetMax'])} budget."
        )
    lines.append(
        f"The cheapest is **{cheapest.title}** in {cheapest.locality} at {_inr(cheapest.rent)}/month."
    )
    lines.append(
        "Rent comes from the listing source; deposit and availability are often not published, so confirm them."
    )

    cards = [_trim(cheapest.to_card())]
    return {
        "reply": "\n\n".join(lines),
        "cards": cards,
        "chips": ["Show cheaper options", "What deposit should I expect?", "How much is brokerage?", "How do visits work?"],
        "understood": _understood(prefs),
        "links": [{"label": "Browse homes", "to": "/explore"}, {"label": "Open calculator", "to": "/calculator"}],
    }


def _reply_deposit(prefs, props):
    pool = _available(props)
    locality = (prefs.get("localities") or [None])[0]
    subset = [p for p in pool if not locality or p.locality == locality] or pool
    if not subset:
        return _empty_reply()

    deposits = sorted(p.deposit for p in subset if p.deposit)
    if not deposits:
        return {
            "reply": (
                f"None of the {len(subset)} current listings in this view publish a deposit amount, so I "
                "won't invent a range.\n\n"
                "In Indore a deposit is usually one to two months' rent and refundable. Ask the owner for the "
                "exact amount and refund timeline, and get both written into the agreement."
            ),
            "cards": [],
            "chips": ["What's the total move-in cost?", "How much is brokerage?", "How do visits work?"],
            "understood": _understood(prefs),
            "links": [{"label": "Open cost calculator", "to": "/calculator"}],
        }

    rents = [p.rent for p in subset if p.rent]
    median = statistics.median(deposits)
    months = median / statistics.mean(rents) if rents else 0
    lines = [
        f"On current listings{' in ' + locality if locality else ''}, deposits run "
        f"**{_inr(deposits[0])}–{_inr(deposits[-1])}**, with a median of **{_inr(median)}**"
        + (f" — roughly {months:.1f} months' rent." if months else ".")
    ]
    lines.append(
        "Deposits are usually refundable, but the timeline and deductions should be written into your agreement."
    )
    lines.append("These figures come from the listings' own data, so confirm the amount with the owner.")

    return {
        "reply": "\n\n".join(lines),
        "cards": [],
        "chips": ["What's the total move-in cost?", "How much is brokerage?", "How do visits work?"],
        "understood": _understood(prefs),
        "links": [{"label": "Open cost calculator", "to": "/calculator"}],
    }


def _reply_brokerage(prefs, props):
    pool = _available(props)
    if not pool:
        return _empty_reply()

    free = [p for p in pool if p.brokerage == 0]
    charged = [p for p in pool if p.brokerage]
    if not free and not charged:
        return {
            "reply": (
                "No current listing publishes a brokerage figure, so I can't say what's typical without "
                "guessing.\n\n"
                "Brokerage is a one-time fee. Ask for it in writing, keep the receipt, and make sure it is "
                "kept separate from the refundable deposit."
            ),
            "cards": [],
            "chips": ["What deposit should I expect?", "What's the total move-in cost?", "How do visits work?"],
            "understood": _understood(prefs),
            "links": [{"label": "Open cost calculator", "to": "/calculator"}],
        }

    lines = [f"**{len(free)} of {len(pool)}** current listings charge no brokerage at all."]
    if charged:
        avg = round(statistics.mean(p.brokerage for p in charged))
        lines.append(
            f"Where it is charged, it averages **{_inr(avg)}** — about "
            f"{avg / statistics.mean([p.rent for p in charged]):.1f} months' rent."
        )
    lines.append(
        "Brokerage is a one-time fee. Ask for a receipt and make sure it is separated from the refundable deposit."
    )
    return {
        "reply": "\n\n".join(lines),
        "cards": [_trim(p.to_card()) for p in free[:2]],
        "chips": ["What deposit should I expect?", "What's the total move-in cost?", "How do visits work?"],
        "understood": _understood(prefs),
        "links": [{"label": "Open cost calculator", "to": "/calculator"}],
    }


def _reply_commute(prefs, props):
    landmark = prefs.get("landmark")
    locality = (prefs.get("localities") or [None])[0]

    if landmark and locality:
        loc = LOCALITY_MAP[locality]
        estimate = commute_estimate({"lat": loc["lat"], "lng": loc["lng"]}, landmark)
        if estimate:
            return {
                "reply": (
                    f"From **{locality}** to **{landmark}** it's about **{estimate['km']} km** and a "
                    f"**{estimate['label']}** commute.\n\n"
                    "That is a straight-line distance with a 1.32 road factor at an assumed 22 km/h, plus 2 minutes — "
                    "a demo estimate, not live routing. Check the route at your actual travel time before deciding."
                ),
                "cards": [],
                "chips": [f"Homes in {locality}", "Which areas are cheapest?", "How do visits work?"],
                "understood": _understood(prefs),
                "links": [{"label": "Browse homes", "to": "/explore"}],
            }

    if landmark:
        ranked = []
        for loc in LOCALITIES:
            estimate = commute_estimate({"lat": loc["lat"], "lng": loc["lng"]}, landmark)
            if estimate:
                ranked.append((estimate["minutes"], loc["name"], estimate))
        ranked.sort()
        bullets = [f"• **{name}** — about {estimate['km']} km · {estimate['label']}" for _, name, estimate in ranked[:3]]
        reply = (
            f"The closest areas to **{landmark}** by demo commute estimate are:\n\n"
            + "\n".join(bullets)
            + "\n\nThese are estimates from straight-line distances, not live routing."
        )
        return {
            "reply": reply,
            "cards": [],
            "chips": [f"Homes in {ranked[0][1]}", "Which areas are cheapest?", "How do visits work?"],
            "understood": _understood(prefs),
            "links": [{"label": "Browse homes", "to": "/explore"}],
        }

    return {
        "reply": (
            "Tell me a landmark and an area — for example, “How far is Vijay Nagar from SGSITS?” — "
            "and I'll estimate the demo commute.\n\n"
            "RentIndore uses straight-line distance with a road factor, not live traffic."
        ),
        "cards": [],
        "chips": ["Commute from Bhawarkua to SGSITS", "Commute from Rau to IIM Indore", "Which areas are cheapest?"],
        "understood": _understood(prefs),
        "links": [{"label": "How Smart Match works", "to": "/how-it-works"}],
    }


def _reply_visit():
    return {
        "reply": (
            "Visits are free and usually take about 30 minutes:\n"
            "• Open any listing and choose **Request a visit**.\n"
            "• Pick a date and time, then add a short note for the owner.\n"
            "• The owner accepts, declines or proposes another time.\n"
            "• Every update appears in your dashboard and notifications.\n\n"
            "You can try the full flow with the demo customer account shown on the login page."
        ),
        "cards": [],
        "chips": ["PG near SGSITS under ₹10,000", "What's the total move-in cost?", "What deposit should I expect?"],
        "understood": [],
        "links": [{"label": "Browse homes", "to": "/explore"}, {"label": "Open my dashboard", "to": "/dashboard"}],
    }


def _reply_compare():
    return {
        "reply": (
            "Use **Compare** to put up to three homes side by side: rent, deposit, brokerage, maintenance, "
            "area, furnishing and amenities.\n\n"
            "Tap the compare button on any property card, then open the compare bar at the bottom of the screen. "
            "The table highlights the lowest rent and the lowest move-in cost."
        ),
        "cards": [],
        "chips": ["Show PGs in Bhawarkua", "What's the total move-in cost?", "How do visits work?"],
        "understood": [],
        "links": [{"label": "Open compare", "to": "/compare"}, {"label": "Browse homes", "to": "/explore"}],
    }


def _reply_safety():
    return {
        "reply": (
            "I can't verify a listing for you, and RentIndore's badges are demo states rather than real checks. "
            "Before you pay anything:\n"
            "• Visit the home in person and meet the owner.\n"
            "• Match the owner's ID to the property details.\n"
            "• Never transfer a deposit before a written agreement and a receipt.\n"
            "• Be wary of anyone who can't meet or asks for money to “hold” a home.\n\n"
            "If something feels off, use **Report listing** on the property page and our trust & safety team will review it."
        ),
        "cards": [],
        "chips": ["How do visits work?", "What deposit should I expect?", "Show PGs in Bhawarkua"],
        "understood": [],
        "links": [{"label": "Read how it works", "to": "/how-it-works"}],
    }


def _reply_cost(prefs, props):
    cards, _, _ = _select(prefs, props)
    if cards:
        card = cards[0]
    else:
        available = _available(props)
        if not available:
            return _empty_reply()
        card = _trim(min(available, key=lambda p: p.rent).to_card())

    parts = [
        ("First month's rent", card.get("rent")),
        ("Refundable deposit", card.get("deposit")),
        ("Brokerage", card.get("brokerage")),
        ("Maintenance", card.get("maintenance")),
    ]
    bullets = [
        f"• {label} — {_inr(value) if value is not None else 'not listed'}" for label, value in parts
    ]

    if any(value is None for _, value in parts[1:]):
        reply = (
            f"On **{card['title']}** in {card['locality']} the monthly rent is {_inr(card['rent'])}. "
            "The source doesn't publish the other move-in costs, so I won't guess a total:\n\n"
            + "\n".join(bullets)
            + "\n\nAsk the owner for a written breakdown before paying anything."
        )
    else:
        total = sum(value for _, value in parts)
        reply = (
            f"On **{card['title']}** in {card['locality']} at {_inr(card['rent'])}/month, plan for about "
            f"**{_inr(total)}** upfront:\n\n"
            + "\n".join(bullets)
            + "\n\nThe deposit is usually refundable; brokerage is one-time. The calculator lets you adjust the deposit and stay length."
        )
    return {
        "reply": reply,
        "cards": [card],
        "chips": ["What deposit should I expect?", "How much is brokerage?", "How do visits work?"],
        "understood": _understood(prefs),
        "links": [{"label": "Open cost calculator", "to": "/calculator"}],
    }


def _reply_localities(props):
    rows = []
    for loc in LOCALITIES:
        rents = [p.rent for p in props if p.locality == loc["name"]]
        avg = round(statistics.mean(rents)) if rents else loc["avgRent"]
        rows.append((loc["name"], avg, len(rents), loc["tagline"]))
    rows.sort(key=lambda row: row[1])

    bullets = [
        f"• **{name}** — {_inr(avg)}/mo avg · {count} listing{'s' if count != 1 else ''} · {tagline}"
        for name, avg, count, tagline in rows
    ]
    reply = (
        "Here's how Indore's areas compare on RentIndore — average demo rent, cheapest first:\n\n"
        + "\n".join(bullets)
        + "\n\nTell me your college or workplace and I'll narrow it down by demo commute, or give me a budget and I'll find homes."
    )
    return {
        "reply": reply,
        "cards": [],
        "chips": ["PG near SGSITS under ₹10,000", "Show homes in Rau", "Commute from Vijay Nagar to SGSITS"],
        "understood": [],
        "links": [{"label": "Explore by area", "to": "/explore"}],
    }


def _reply_availability(props):
    available = [p for p in props if p.is_available]
    lines = [
        f"**{len(available)} of {len(props)}** approved listings are currently marked available."
    ]
    if available:
        soon = sorted(available, key=lambda p: p.rent)[:2]
        lines.append(
            "Cheapest available right now: "
            + " and ".join(f"**{p.title}** ({p.locality}) at {_inr(p.rent)}/month" for p in soon)
            + "."
        )
    lines.append(
        "Most listings don't publish availability — confirm the move-in date with the owner before you plan around it."
    )
    return {
        "reply": "\n\n".join(lines),
        "cards": [_trim(p.to_card()) for p in available[:2]],
        "chips": ["Show PGs in Bhawarkua", "How do visits work?", "What deposit should I expect?"],
        "understood": [],
        "links": [{"label": "Browse available homes", "to": "/explore"}],
    }


def _reply_account():
    return {
        "reply": (
            "Sign in from the **Login** page. This is a demo build, so it has one-tap demo accounts:\n"
            "• Customer — customer@rentindore.in / demo1234\n"
            "• Owner — owner@rentindore.in / demo1234\n"
            "• Admin — admin@rentindore.in / demo1234\n\n"
            "You can also register your own customer account. Saved homes and visit requests need an account."
        ),
        "cards": [],
        "chips": ["How do visits work?", "Show PGs in Bhawarkua", "What can you do?"],
        "understood": [],
        "links": [{"label": "Sign in", "to": "/login"}, {"label": "Create an account", "to": "/register"}],
    }


def _reply_help():
    return {
        "reply": (
            "I'm the RentIndore concierge. I can help with:\n"
            "• Finding homes by budget, area, type, amenities and demo commute.\n"
            "• Deposits, brokerage and total move-in cost.\n"
            "• Comparing areas and checking what's available.\n"
            "• Booking a visit and tracking the owner's reply.\n\n"
            "I answer from RentIndore's demo listing data, not the open web. Try: “PG near SGSITS under ₹10,000 with Wi-Fi and food”."
        ),
        "cards": [],
        "chips": DEFAULT_CHIPS,
        "understood": [],
        "links": [{"label": "Start Smart Match", "to": "/smart-match"}],
    }


def _reply_greeting():
    return {
        "reply": (
            "Hi! I'm the RentIndore concierge. Tell me your budget, preferred area and what matters to you — "
            "or ask about deposits, commutes or booking a visit.\n\n"
            "For example: “PG near SGSITS under ₹10,000 with Wi-Fi and food”."
        ),
        "cards": [],
        "chips": DEFAULT_CHIPS,
        "understood": [],
        "links": [{"label": "Start Smart Match", "to": "/smart-match"}],
    }


def _reply_thanks():
    return {
        "reply": "Happy to help. Want me to look at another area, a lower budget, or how visits work?",
        "cards": [],
        "chips": ["Show cheaper options", "Which areas are cheapest?", "How do visits work?"],
        "understood": [],
        "links": [],
    }


def _reply_fallback():
    return {
        "reply": (
            "I can help you find a rental, understand deposits and move-in costs, compare areas or book a visit.\n\n"
            "Try something like: “2 BHK in Vijay Nagar under ₹18,000” or “What deposit should I expect in Rau?”"
        ),
        "cards": [],
        "chips": DEFAULT_CHIPS,
        "understood": [],
        "links": [{"label": "Explore properties", "to": "/explore"}],
    }


def _empty_reply():
    return {
        "reply": "There are no listings to answer that right now. Try browsing the full catalogue instead.",
        "cards": [],
        "chips": DEFAULT_CHIPS,
        "understood": [],
        "links": [{"label": "Browse homes", "to": "/explore"}],
    }


# ---------------------------------------------------------------------------
# Route
# ---------------------------------------------------------------------------


@assistant_bp.post("/chat")
def chat():
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Ask me something about renting in Indore."}), 400
    message = message[:MAX_MESSAGE]

    text = _normalize(message)
    props = _approved()
    prefs = _parse_prefs(message)
    prefs = _merge_history(prefs, message, data.get("history"))
    intent = _detect_intent(text, prefs)

    if intent == "greeting":
        payload = _reply_greeting()
    elif intent == "help":
        payload = _reply_help()
    elif intent == "thanks":
        payload = _reply_thanks()
    elif intent == "deposit":
        payload = _reply_deposit(prefs, props)
    elif intent == "brokerage":
        payload = _reply_brokerage(prefs, props)
    elif intent == "commute":
        payload = _reply_commute(prefs, props)
    elif intent == "visit":
        payload = _reply_visit()
    elif intent == "compare":
        payload = _reply_compare()
    elif intent == "safety":
        payload = _reply_safety()
    elif intent == "cost":
        payload = _reply_cost(prefs, props)
    elif intent == "account":
        payload = _reply_account()
    elif intent == "localities":
        payload = _reply_localities(props)
    elif intent == "availability":
        payload = _reply_availability(props)
    elif intent == "rent":
        payload = _reply_rent(prefs, props)
    elif intent == "find":
        payload = _reply_find(prefs, props)
    else:
        payload = _reply_fallback()

    payload["demo"] = True
    payload["intent"] = intent
    return jsonify(payload)
