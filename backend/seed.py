"""Seed RentIndore with realistic demo content.

Every listing here is fictional demo data and is flagged `is_demo` so the UI can
label it. Owner/document verification flags are demo states, not real checks.
"""

from datetime import date, datetime, timedelta

from .data import LOCALITY_MAP
from .models import (
    Favorite,
    Inquiry,
    Notification,
    Property,
    Report,
    User,
    VisitRequest,
    db,
)

DEMO_PASSWORD = "demo1234"


def _d(days):
    return (date.today() + timedelta(days=days)).strftime("%Y-%m-%d")


def _loc(name, jitter=0.0):
    l = LOCALITY_MAP[name]
    return round(l["lat"] + jitter, 5), round(l["lng"] - jitter, 5)


IMG = {
    "living": "/img/living-2bhk.jpg",
    "bedroom": "/img/bedroom.jpg",
    "kitchen": "/img/kitchen.jpg",
    "pg": "/img/pg-room.jpg",
    "shared": "/img/shared-flat.jpg",
    "house": "/img/independent-house.jpg",
    "building": "/img/building.jpg",
    "street": "/img/street.jpg",
    "terrace": "/img/terrace.jpg",
    "hero": "/img/hero.jpg",
}


def seed_if_empty():
    if User.query.first():
        return

    users = [
        User(
            name="Aarav Sharma",
            email="customer@rentindore.in",
            role="customer",
            phone="+91 98260 11223",
            bio="Final-year SGSITS student looking for a PG within walking distance of college.",
            avatar_tone="teal",
        ),
        User(
            name="Ritu Malhotra",
            email="owner@rentindore.in",
            role="owner",
            phone="+91 90090 44551",
            bio="Indore-based owner managing PGs and family apartments across Bhawarkua and Vijay Nagar.",
            avatar_tone="navy",
            owner_verified=True,
            documents_verified=True,
        ),
        User(
            name="Vikram Rathore",
            email="owner2@rentindore.in",
            role="owner",
            phone="+91 93030 77821",
            bio="Second-generation landlord in Nipania and Scheme 78.",
            avatar_tone="sand",
            owner_verified=True,
            documents_verified=False,
        ),
        User(
            name="Ananya Jain",
            email="ananya@example.com",
            role="customer",
            phone="+91 97555 30211",
            bio="Product designer relocating to Indore.",
            avatar_tone="plum",
        ),
        User(
            name="Priya Nair",
            email="priya@example.com",
            role="customer",
            phone="+91 96888 11290",
            bio="Working professional at Infosys.",
            avatar_tone="teal",
        ),
        User(
            name="RentIndore Ops",
            email="admin@rentindore.in",
            role="admin",
            phone="+91 731 400 2020",
            bio="Trust & safety team.",
            avatar_tone="navy",
        ),
    ]
    for u in users:
        u.set_password(DEMO_PASSWORD)
    db.session.add_all(users)
    db.session.flush()

    customer, owner1, owner2, ananya, priya, admin = users

    def P(
        title, locality, ptype, bhk, rent, deposit, brokerage, maintenance,
        furnishing, area, amenities, images, description, rules, owner,
        rating, reviews, days_ago, status="approved", verified=(True, True),
        available_from="Immediately", available=True, views=120, jitter=0.004,
    ):
        lat, lng = _loc(locality, jitter)
        prop = Property(
            owner_id=owner.id,
            title=title,
            description=description,
            locality=locality,
            address=f"{locality}, Indore, Madhya Pradesh",
            property_type=ptype,
            bhk=bhk,
            rent=rent,
            deposit=deposit,
            brokerage=brokerage,
            maintenance=maintenance,
            furnishing=furnishing,
            area_sqft=area,
            floor="2nd of 4",
            amenities=amenities,
            images=images,
            rules=rules,
            available_from=available_from,
            is_available=available,
            status=status,
            is_demo=True,
            lat=lat,
            lng=lng,
            coords_verified=False,
            verification_status="verified" if verified[0] else "pending",
            owner_verified=verified[0],
            docs_verified=verified[1],
            last_confirmed=_d(-days_ago),
            rating=rating,
            reviews_count=reviews,
            views=views,
            created_at=datetime.utcnow() - timedelta(days=days_ago),
        )
        db.session.add(prop)
        return prop

    rules_std = [
        "1 month notice before vacating",
        "No smoking inside the flat",
        "Guests allowed till 9 PM",
        "Police verification required",
    ]

    props = [
        P(
            "Sunlit 2 BHK off Vijay Nagar Square", "Vijay Nagar", "2 BHK", "2", 21000, 42000, 10500, 1200,
            "Semi-Furnished", 1050,
            ["wifi", "parking", "lift", "power-backup", "security", "water", "balcony"],
            [IMG["living"], IMG["bedroom"], IMG["kitchen"]],
            "A bright, east-facing 2 BHK on the third floor of a quiet gated society, five minutes from Vijay Nagar Square. "
            "The living room opens onto a wide balcony with a view of the colony park, and both bedrooms have built-in wardrobes. "
            "Walk to C21 Mall, cafés on Scheme 54 and the BRTS corridor.",
            rules_std, owner1, 4.6, 38, 3, views=412,
        ),
        P(
            "Student PG a 3-min walk from SGSITS", "Bhawarkua", "PG", None, 7500, 7500, 0, 0,
            "Furnished", 180,
            ["wifi", "food", "ac", "laundry", "housekeeping", "security", "cctv", "power-backup"],
            [IMG["pg"], IMG["shared"], IMG["bedroom"]],
            "Single-occupancy PG built for SGSITS students: study desk, wardrobe, attached washroom and unlimited Wi-Fi. "
            "Two home-style meals a day, filtered water and a warden on-site. The college gate is a three-minute walk down Park Road.",
            ["No guests after 9 PM", "Vegetarian meals only", "2 months notice", "ID proof required"],
            owner1, 4.4, 214, 1, views=986, available_from="Immediately", jitter=0.002,
        ),
        P(
            "Maple Girls Hostel — Bhawarkua", "Bhawarkua", "Hostel", None, 8500, 10000, 0, 0,
            "Furnished", 200,
            ["wifi", "food", "ac", "security", "cctv", "laundry", "housekeeping", "water"],
            [IMG["bedroom"], IMG["pg"], IMG["shared"]],
            "A secure, managed girls hostel with 24×7 warden, CCTV at every entrance and biometric entry. "
            "Rooms are twin-sharing with individual study desks; breakfast and dinner are included. "
            "Close to SGSITS, DAVV and the Bhawarkua coaching belt.",
            ["Girls only", "Entry closes at 10 PM", "No smoking or alcohol", "Parent consent required"],
            owner1, 4.5, 96, 6, verified=(True, False), jitter=0.003,
        ),
        P(
            "Quiet studio in Silicon City", "Silicon City", "Single Room", None, 9500, 19000, 0, 800,
            "Semi-Furnished", 380,
            ["wifi", "parking", "power-backup", "water", "lift", "security"],
            [IMG["pg"], IMG["building"], IMG["bedroom"]],
            "A compact, well-kept studio in a newer Silicon City block — ideal for a single working professional. "
            "Comes with a bed, wardrobe, AC and a small kitchenette. The society has a park, covered parking and 24×7 water.",
            rules_std, owner1, 4.2, 27, 9, views=233, jitter=0.006,
        ),
        P(
            "Shared 3 BHK with two working professionals", "Nipania", "Shared Flat", None, 8000, 16000, 0, 1000,
            "Furnished", 1200,
            ["wifi", "parking", "ac", "furnished", "lift", "water", "balcony"],
            [IMG["shared"], IMG["bedroom"], IMG["kitchen"]],
            "One private room available in a friendly 3 BHK shared by two professionals. Common living room, modular kitchen "
            "and a balcony that gets lovely evening light. Rent includes Wi-Fi and society maintenance; electricity is split three ways.",
            ["Shared accommodation", "Working professionals preferred", "No smoking indoors", "1 month notice"],
            owner2, 4.3, 41, 4, views=301, jitter=0.003,
        ),
        P(
            "Family 2 BHK with a park view", "Nipania", "2 BHK", "2", 18500, 37000, 9250, 900,
            "Semi-Furnished", 980,
            ["parking", "lift", "security", "power-backup", "water", "balcony", "public-transport"],
            [IMG["living"], IMG["kitchen"], IMG["bedroom"]],
            "A calm, family-friendly 2 BHK overlooking the Nipania garden. Schools, a supermarket and two hospitals are within "
            "a kilometre. The building has a lift, covered parking and a part-time caretaker.",
            rules_std, owner2, 4.7, 52, 12, views=268, jitter=0.005,
        ),
        P(
            "Furnished 1 BHK in the heart of Palasia", "Palasia", "1 BHK", "1", 14000, 28000, 7000, 700,
            "Furnished", 620,
            ["wifi", "ac", "furnished", "lift", "parking", "power-backup", "public-transport"],
            [IMG["bedroom"], IMG["living"], IMG["kitchen"]],
            "Move-in-ready 1 BHK two lanes from Palasia Square. Sofa, bed, wardrobe, AC, fridge and washing machine included. "
            "Step out to Sarafa for late-night food or take the BRTS anywhere in the city.",
            rules_std, owner1, 4.1, 33, 7, views=357, jitter=0.002,
        ),
        P(
            "Independent house with a private terrace", "Rajendra Nagar", "Independent House", "2", 24000, 48000, 0, 0,
            "Unfurnished", 1450,
            ["parking", "water", "power-backup", "balcony", "security"],
            [IMG["house"], IMG["terrace"], IMG["living"]],
            "A full independent house with its own gate, two bedrooms, a large living room and a private terrace upstairs. "
            "Best suited to a family that wants space, privacy and a quiet colony. Two-wheeler and car parking inside the gate.",
            ["Family preferred", "No pets", "6 months deposit negotiable", "11 month agreement"],
            owner2, 4.5, 19, 15, views=194, jitter=0.004,
        ),
        P(
            "Budget single room for students in Rau", "Rau", "Single Room", None, 5500, 5500, 0, 300,
            "Unfurnished", 220,
            ["water", "public-transport", "parking"],
            [IMG["pg"], IMG["street"], IMG["house"]],
            "A simple, clean single room in Rau with an attached bathroom and a separate entrance. "
            "Bus stop is a two-minute walk and Medi-Caps is a short auto ride away. Best for a student who wants low rent and no frills.",
            ["Students preferred", "No loud music", "1 month notice", "ID proof required"],
            owner2, 3.9, 64, 20, views=176, verified=(True, False), jitter=0.007,
        ),
        P(
            "PG near Medi-Caps with meals included", "Rau", "PG", None, 6500, 6500, 0, 0,
            "Furnished", 170,
            ["wifi", "food", "laundry", "security", "water", "power-backup"],
            [IMG["pg"], IMG["bedroom"], IMG["shared"]],
            "Friendly, well-run PG ten minutes from Medi-Caps University. Rent includes three meals, Wi-Fi and weekly laundry. "
            "Rooms are double-sharing with individual beds, desks and lockable wardrobes.",
            ["No guests after 9 PM", "Vegetarian meals", "ID proof required", "2 months notice"],
            owner2, 4.2, 118, 11, views=428, jitter=0.005,
        ),
        P(
            "Gated-society 2 BHK in Scheme 78", "Scheme 78", "2 BHK", "2", 26000, 52000, 13000, 1500,
            "Furnished", 1150,
            ["wifi", "parking", "lift", "power-backup", "security", "gym", "water", "balcony"],
            [IMG["living"], IMG["bedroom"], IMG["building"]],
            "Premium 2 BHK in one of Scheme 78's best-maintained societies, with a clubhouse, gym and children's play area. "
            "Fully furnished with a sofa set, dining table, beds and modular kitchen. Five minutes to Vijay Nagar and the bypass.",
            rules_std, owner1, 4.8, 44, 2, views=512, jitter=0.003,
        ),
        P(
            "Premium 2 BHK on Super Corridor", "Super Corridor", "2 BHK", "2", 22000, 44000, 11000, 1400,
            "Semi-Furnished", 1080,
            ["wifi", "parking", "lift", "power-backup", "security", "gym", "balcony", "water"],
            [IMG["living"], IMG["bedroom"], IMG["building"]],
            "A newer tower on Super Corridor with a gym, landscaped podium and covered parking. "
            "Ideal for Infosys and IT-park professionals — the campus is a short drive and the airport is 20 minutes away. "
            "Semi-furnished with wardrobes, modular kitchen and AC points.",
            rules_std, owner2, 4.6, 24, 5, views=287, jitter=0.008,
        ),
        P(
            "1 BHK near Bhawarkua Main Road", "Bhawarkua", "1 BHK", "1", 11000, 22000, 5500, 500,
            "Semi-Furnished", 640,
            ["wifi", "parking", "water", "power-backup", "public-transport"],
            [IMG["bedroom"], IMG["kitchen"], IMG["living"]],
            "Practical 1 BHK on the first floor, two minutes from Bhawarkua Square. Bed, wardrobe, geyser and a small balcony. "
            "Buses to every part of Indore stop at the corner; SGSITS is a ten-minute walk.",
            rules_std, owner1, 4.0, 22, 8, views=241, jitter=0.001,
        ),
        P(
            "Shared flat for two in Vijay Nagar", "Vijay Nagar", "Shared Flat", None, 9500, 19000, 0, 900,
            "Furnished", 900,
            ["wifi", "ac", "furnished", "parking", "lift", "security", "balcony"],
            [IMG["shared"], IMG["bedroom"], IMG["kitchen"]],
            "A bright two-sharing room in a furnished flat behind Vijay Nagar's main market. "
            "Wi-Fi, AC, washing machine and fridge included. Cafés, gyms and the BRTS are all within walking distance.",
            ["Shared accommodation", "Working professionals or students", "No smoking indoors", "1 month notice"],
            owner1, 4.2, 37, 10, views=319, jitter=0.005,
        ),
        P(
            "PG in Mahalaxmi Nagar with Wi-Fi & food", "Mahalaxmi Nagar", "PG", None, 7000, 7000, 0, 0,
            "Furnished", 165,
            ["wifi", "food", "security", "water", "power-backup", "housekeeping"],
            [IMG["pg"], IMG["shared"], IMG["bedroom"]],
            "Clean, well-managed PG in Mahalaxmi Nagar with home-cooked meals and strong Wi-Fi for online classes. "
            "Single and twin-sharing rooms available, with RO water, daily cleaning and a common study area.",
            ["No guests after 9 PM", "Vegetarian meals", "ID proof required", "1 month notice"],
            owner2, 4.1, 87, 14, views=205, jitter=0.004,
        ),
        P(
            "Furnished 2 BHK in Palasia", "Palasia", "2 BHK", "2", 24000, 48000, 12000, 1000,
            "Furnished", 1020,
            ["wifi", "ac", "furnished", "parking", "lift", "security", "power-backup"],
            [IMG["living"], IMG["kitchen"], IMG["bedroom"]],
            "Fully furnished 2 BHK in a quiet lane off Palasia — sofas, dining table, beds, wardrobes, ACs and a modular kitchen. "
            "Perfect for a small family or two professionals who want to live in the centre of the city.",
            rules_std, owner1, 4.4, 29, 18, views=298, jitter=0.003,
        ),
        P(
            "Independent house near Bhawarkua", "Bhawarkua", "Independent House", "2", 19000, 38000, 0, 0,
            "Unfurnished", 1250,
            ["parking", "water", "power-backup", "balcony"],
            [IMG["house"], IMG["living"], IMG["terrace"]],
            "An independent 2 BHK house with a small front yard, ideal for a family that wants privacy near the city centre. "
            "Separate water tank, covered two-wheeler parking and a sunny terrace. Schools and the main market are nearby.",
            ["Family preferred", "No pets", "11 month agreement", "2 months notice"],
            owner2, 4.3, 16, 22, views=151, verified=(True, False), jitter=0.002,
        ),
        P(
            "Compact single room near Rajwada", "Palasia", "Single Room", None, 6000, 12000, 0, 400,
            "Unfurnished", 200,
            ["water", "public-transport", "power-backup"],
            [IMG["pg"], IMG["street"], IMG["bedroom"]],
            "A no-fuss single room for one person, five minutes from Rajwada and the old city markets. "
            "Attached bathroom, 24×7 water and a separate entrance. Great if you want the lowest possible rent in central Indore.",
            ["Single occupant only", "No smoking", "1 month notice", "ID proof required"],
            owner2, 3.8, 31, 25, views=132, verified=(False, False), jitter=0.004,
        ),
        P(
            "New 2 BHK in Nipania, ready to move", "Nipania", "2 BHK", "2", 20000, 40000, 10000, 1100,
            "Semi-Furnished", 990,
            ["parking", "lift", "power-backup", "security", "water", "balcony"],
            [IMG["living"], IMG["bedroom"], IMG["building"]],
            "Freshly painted 2 BHK in a new Nipania society with a lift, power backup and covered parking. "
            "Awaiting listing approval — this demo entry shows the owner submission flow.",
            rules_std, owner2, 0, 0, 0, status="pending", views=4, jitter=0.004,
        ),
        P(
            "Studio on Super Corridor (new listing)", "Super Corridor", "Single Room", None, 15000, 30000, 0, 900,
            "Furnished", 420,
            ["wifi", "ac", "furnished", "lift", "security", "power-backup"],
            [IMG["bedroom"], IMG["pg"], IMG["building"]],
            "A furnished studio with a kitchenette and a city-facing window, submitted for approval. "
            "This demo entry lets you exercise the admin review flow.",
            rules_std, owner1, 0, 0, 0, status="pending", views=2, jitter=0.006,
        ),
    ]
    db.session.add_all(props)
    db.session.flush()

    # Favourites for the demo customer
    db.session.add_all([
        Favorite(user_id=customer.id, property_id=props[0].id),
        Favorite(user_id=customer.id, property_id=props[1].id),
        Favorite(user_id=customer.id, property_id=props[10].id),
        Favorite(user_id=ananya.id, property_id=props[5].id),
    ])

    # Visit requests covering each state
    visits = [
        VisitRequest(
            property_id=props[3].id, customer_id=customer.id,
            preferred_date=_d(2), preferred_time="11:00 AM",
            message="Hi! I'm a final-year SGSITS student. Could I see the studio this week?",
            status="pending", created_at=datetime.utcnow() - timedelta(hours=20),
        ),
        VisitRequest(
            property_id=props[0].id, customer_id=customer.id,
            preferred_date=_d(4), preferred_time="5:30 PM",
            message="Would love to see the flat with my parents.",
            status="accepted", owner_note="Confirmed. Ask for Ritu at the gate.",
            created_at=datetime.utcnow() - timedelta(days=2),
        ),
        VisitRequest(
            property_id=props[6].id, customer_id=ananya.id,
            preferred_date=_d(3), preferred_time="4:00 PM",
            message="Is the flat available from the 1st?",
            status="alternative", alternative_date=_d(5), alternative_time="6:00 PM",
            owner_note="I'm travelling on that date — would the 5th at 6 PM work?",
            created_at=datetime.utcnow() - timedelta(days=1),
        ),
        VisitRequest(
            property_id=props[4].id, customer_id=priya.id,
            preferred_date=_d(1), preferred_time="10:00 AM",
            message="Working at Infosys, looking to move in next month.",
            status="pending", created_at=datetime.utcnow() - timedelta(hours=5),
        ),
    ]
    db.session.add_all(visits)

    db.session.add_all([
        Inquiry(
            property_id=props[0].id, customer_id=customer.id,
            message="Is the rent negotiable for a 12-month agreement? Also, is a parking spot included?",
            status="new", created_at=datetime.utcnow() - timedelta(days=1),
        ),
        Inquiry(
            property_id=props[1].id, customer_id=priya.id,
            message="Do you allow working professionals, or is the PG students-only?",
            status="replied", reply="Both are welcome — we currently have two working professionals.",
            created_at=datetime.utcnow() - timedelta(days=3),
        ),
    ])

    db.session.add_all([
        Notification(
            user_id=customer.id, title="Your visit is confirmed",
            body="Ritu Malhotra confirmed your visit to Sunlit 2 BHK off Vijay Nagar Square.",
            kind="success", link="/dashboard/visits",
            created_at=datetime.utcnow() - timedelta(hours=6),
        ),
        Notification(
            user_id=customer.id, title="3 new homes match your lifestyle",
            body="Fresh matches in Bhawarkua and Rau within ₹10,000.",
            kind="match", link="/smart-match/results",
            created_at=datetime.utcnow() - timedelta(hours=15),
        ),
        Notification(
            user_id=customer.id, title="Welcome to RentIndore",
            body="Save homes, compare costs and request visits in one place.",
            kind="info", link="/explore",
            is_read=True, created_at=datetime.utcnow() - timedelta(days=4),
        ),
        Notification(
            user_id=owner1.id, title="New visit request",
            body="Aarav Sharma wants to visit Student PG a 3-min walk from SGSITS.",
            kind="info", link="/owner/visits",
            created_at=datetime.utcnow() - timedelta(hours=20),
        ),
    ])

    db.session.add_all([
        Report(
            property_id=props[17].id, user_id=ananya.id, reason="Incorrect rent",
            details="The rent shown looks lower than what the owner quoted on call.",
            status="open", created_at=datetime.utcnow() - timedelta(days=2),
        ),
        Report(
            property_id=props[7].id, user_id=priya.id, reason="Already rented",
            details="The owner mentioned this house is no longer available.",
            status="open", created_at=datetime.utcnow() - timedelta(days=4),
        ),
    ])

    db.session.commit()
