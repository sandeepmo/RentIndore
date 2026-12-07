export const AMENITY_LABELS = {
  wifi: "Wi-Fi",
  food: "Food / Mess",
  parking: "Parking",
  furnished: "Furnished",
  ac: "Air conditioning",
  security: "24×7 Security",
  "power-backup": "Power backup",
  gym: "Gym",
  "public-transport": "Public transport",
  laundry: "Laundry",
  lift: "Lift",
  water: "24×7 Water",
  housekeeping: "Housekeeping",
  cctv: "CCTV",
  balcony: "Balcony",
};

export const AMENITY_ICONS = {
  wifi: "wifi",
  food: "food",
  parking: "parking",
  furnished: "sofa",
  ac: "ac",
  security: "shield",
  "power-backup": "bolt",
  gym: "gym",
  "public-transport": "bus",
  laundry: "laundry",
  lift: "lift",
  water: "water",
  housekeeping: "broom",
  cctv: "cctv",
  balcony: "balcony",
};

export const TYPE_ICONS = {
  PG: "pg",
  Hostel: "hostel",
  "Single Room": "room",
  "Shared Flat": "shared",
  "1 BHK": "one",
  "2 BHK": "two",
  "Independent House": "house",
};

export const TIME_SLOTS = [
  "10:00 AM",
  "11:00 AM",
  "12:00 PM",
  "1:00 PM",
  "3:00 PM",
  "4:00 PM",
  "5:00 PM",
  "6:00 PM",
  "7:00 PM",
];

export const PROPERTY_IMAGE_CHOICES = [
  { src: "/img/living-2bhk.jpg", label: "Living room" },
  { src: "/img/bedroom.jpg", label: "Bedroom" },
  { src: "/img/kitchen.jpg", label: "Kitchen" },
  { src: "/img/pg-room.jpg", label: "PG room" },
  { src: "/img/shared-flat.jpg", label: "Shared flat" },
  { src: "/img/independent-house.jpg", label: "House" },
  { src: "/img/building.jpg", label: "Building" },
  { src: "/img/terrace.jpg", label: "Terrace" },
  { src: "/img/hero.jpg", label: "Living space" },
  { src: "/img/street.jpg", label: "Neighbourhood" },
];

export const VISIT_STATUS = {
  pending: { label: "Awaiting owner", tone: "amber" },
  accepted: { label: "Confirmed", tone: "green" },
  rejected: { label: "Declined", tone: "red" },
  alternative: { label: "New time proposed", tone: "blue" },
  completed: { label: "Completed", tone: "grey" },
};

export const MATCH_CRITERIA = [
  { key: "budget", label: "Budget fit", weight: 25 },
  { key: "location", label: "Location & commute", weight: 25 },
  { key: "amenities", label: "Amenities", weight: 20 },
  { key: "type", label: "Property type", weight: 15 },
  { key: "furnishing", label: "Furnishing", weight: 10 },
  { key: "availability", label: "Availability", weight: 5 },
];

export const LOCATIONS = [
  "Bhawarkua",
  "Vijay Nagar",
  "Rau",
  "Silicon City",
  "Nipania",
  "Palasia",
  "Rajendra Nagar",
  "Super Corridor",
  "Scheme 78",
  "Mahalaxmi Nagar",
];
