"""Indore-specific reference data used across the API."""

LOCALITIES = [
    {
        "name": "Bhawarkua",
        "lat": 22.6930,
        "lng": 75.8680,
        "image": "/img/street.jpg",
        "tagline": "Student central",
        "blurb": "Walkable streets around SGSITS, coaching hubs and the city's best chaat.",
        "avgRent": 9000,
        "vibe": "Students & first-jobbers",
    },
    {
        "name": "Vijay Nagar",
        "lat": 22.7533,
        "lng": 75.8937,
        "image": "/img/building.jpg",
        "tagline": "The all-rounder",
        "blurb": "Malls, offices and cafés with easy access to the entire city.",
        "avgRent": 17500,
        "vibe": "Working professionals",
    },
    {
        "name": "Rau",
        "lat": 22.6333,
        "lng": 75.8000,
        "image": "/img/independent-house.jpg",
        "tagline": "Budget-friendly",
        "blurb": "Affordable rooms and family homes near Medi-Caps and Symbiosis.",
        "avgRent": 7000,
        "vibe": "Students & families",
    },
    {
        "name": "Silicon City",
        "lat": 22.6900,
        "lng": 75.8450,
        "image": "/img/terrace.jpg",
        "tagline": "New-age living",
        "blurb": "Planned township with wide roads, parks and newer buildings.",
        "avgRent": 13000,
        "vibe": "Young families",
    },
    {
        "name": "Nipania",
        "lat": 22.7485,
        "lng": 75.8900,
        "image": "/img/living-2bhk.jpg",
        "tagline": "Family favourite",
        "blurb": "Quiet, green and packed with schools, hospitals and supermarkets.",
        "avgRent": 19000,
        "vibe": "Families",
    },
    {
        "name": "Palasia",
        "lat": 22.7243,
        "lng": 75.8839,
        "image": "/img/shared-flat.jpg",
        "tagline": "City centre",
        "blurb": "Central, connected and steps away from the best food in Indore.",
        "avgRent": 16000,
        "vibe": "Professionals",
    },
    {
        "name": "Rajendra Nagar",
        "lat": 22.7000,
        "lng": 75.8400,
        "image": "/img/kitchen.jpg",
        "tagline": "Peaceful & established",
        "blurb": "Leafy, well-planned colony with independent houses and schools.",
        "avgRent": 14500,
        "vibe": "Families",
    },
    {
        "name": "Super Corridor",
        "lat": 22.7300,
        "lng": 75.8300,
        "image": "/img/building.jpg",
        "tagline": "Future-facing",
        "blurb": "IT campuses, new towers and quick airport access.",
        "avgRent": 20000,
        "vibe": "Tech professionals",
    },
    {
        "name": "Scheme 78",
        "lat": 22.7560,
        "lng": 75.8900,
        "image": "/img/bedroom.jpg",
        "tagline": "Premium & planned",
        "blurb": "Wide roads, gated societies and some of the city's best cafés.",
        "avgRent": 21000,
        "vibe": "Professionals & families",
    },
    {
        "name": "Mahalaxmi Nagar",
        "lat": 22.7600,
        "lng": 75.8600,
        "image": "/img/pg-room.jpg",
        "tagline": "Value for money",
        "blurb": "Budget PGs and shared flats with good transport links.",
        "avgRent": 8500,
        "vibe": "Students",
    },
]

LANDMARKS = [
    {"name": "SGSITS", "area": "Bhawarkua", "lat": 22.6937, "lng": 75.8685, "kind": "College"},
    {"name": "DAVV Takshashila Campus", "area": "Bhawarkua", "lat": 22.6885, "lng": 75.8610, "kind": "College"},
    {"name": "Medi-Caps University", "area": "Rau", "lat": 22.6255, "lng": 75.8215, "kind": "College"},
    {"name": "Symbiosis University", "area": "Rau", "lat": 22.6290, "lng": 75.8030, "kind": "College"},
    {"name": "IIM Indore", "area": "Rau–Pithampur Road", "lat": 22.6373, "lng": 75.7885, "kind": "College"},
    {"name": "Infosys Campus", "area": "Super Corridor", "lat": 22.7280, "lng": 75.8200, "kind": "Workplace"},
    {"name": "Crystal IT Park", "area": "Ring Road", "lat": 22.7206, "lng": 75.8720, "kind": "Workplace"},
    {"name": "Brilliant Convention Centre", "area": "Vijay Nagar", "lat": 22.7470, "lng": 75.8900, "kind": "Landmark"},
    {"name": "Bombay Hospital", "area": "Vijay Nagar", "lat": 22.7448, "lng": 75.8862, "kind": "Hospital"},
    {"name": "Indore Railway Station", "area": "Central Indore", "lat": 22.7170, "lng": 75.8680, "kind": "Transit"},
    {"name": "Devi Ahilyabai Holkar Airport", "area": "Aerodrome Road", "lat": 22.7210, "lng": 75.8010, "kind": "Transit"},
]

PROPERTY_TYPES = [
    {"key": "PG", "label": "PG", "sub": "Furnished rooms with meals", "icon": "pg"},
    {"key": "Hostel", "label": "Hostel", "sub": "Student living, managed", "icon": "hostel"},
    {"key": "Single Room", "label": "Single Room", "sub": "Your own private space", "icon": "room"},
    {"key": "Shared Flat", "label": "Shared Flat", "sub": "Split rent with flatmates", "icon": "shared"},
    {"key": "1 BHK", "label": "1 BHK", "sub": "Compact and independent", "icon": "one"},
    {"key": "2 BHK", "label": "2 BHK", "sub": "Room to grow", "icon": "two"},
    {"key": "Independent House", "label": "Independent House", "sub": "Your own gate and terrace", "icon": "house"},
    {"key": "Co-living", "label": "Co-living", "sub": "Managed shared living", "icon": "shared"},
]

AMENITIES = [
    {"key": "wifi", "label": "Wi-Fi", "icon": "wifi"},
    {"key": "food", "label": "Food / Mess", "icon": "food"},
    {"key": "parking", "label": "Parking", "icon": "parking"},
    {"key": "furnished", "label": "Furnished", "icon": "sofa"},
    {"key": "ac", "label": "Air Conditioning", "icon": "ac"},
    {"key": "security", "label": "24×7 Security", "icon": "shield"},
    {"key": "power-backup", "label": "Power Backup", "icon": "bolt"},
    {"key": "gym", "label": "Gym", "icon": "gym"},
    {"key": "public-transport", "label": "Public Transport", "icon": "bus"},
    {"key": "laundry", "label": "Laundry", "icon": "laundry"},
    {"key": "lift", "label": "Lift", "icon": "lift"},
    {"key": "water", "label": "24×7 Water", "icon": "water"},
    {"key": "housekeeping", "label": "Housekeeping", "icon": "broom"},
    {"key": "cctv", "label": "CCTV", "icon": "cctv"},
    {"key": "balcony", "label": "Balcony", "icon": "balcony"},
]

AMENITY_LABELS = {a["key"]: a["label"] for a in AMENITIES}
LOCALITY_MAP = {l["name"]: l for l in LOCALITIES}
LANDMARK_MAP = {l["name"]: l for l in LANDMARKS}

# Imported listings keep their locality exactly as the source lists it. Only
# unambiguous spelling/neighbourhood variants are grouped onto a curated area,
# and that group is used solely for an APPROXIMATE map marker.
LOCALITY_GROUPS = {
    "vijay nagar": "Vijay Nagar",
    "scheme no 54": "Vijay Nagar",
    "scheme no 113": "Vijay Nagar",
    "scheme no 114": "Vijay Nagar",
    "scheme 78, vijay nagar": "Scheme 78",
    "scheme 78": "Scheme 78",
    "bhanwar kuwa": "Bhawarkua",
    "bhawarkua main road": "Bhawarkua",
    "davv takshila parisar": "Bhawarkua",
    "takshashila nagar": "Bhawarkua",
    "new palasia": "Palasia",
    "old palasia": "Palasia",
    "palasia": "Palasia",
    "mahalaxmi nagar": "Mahalaxmi Nagar",
}

SHARING_OPTIONS = ["Single", "Double", "Triple", "4 Sharing"]
GENDER_OPTIONS = ["Boys", "Girls", "Co-ed"]
EXTERNAL_SOURCE_STATUS = "External source - pending verification"
