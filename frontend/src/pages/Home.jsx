import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Icon } from "../components/Icons";
import PropertyCard from "../components/PropertyCard";
import { SectionHeading, MatchRing, Badge } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, AMENITY_LABELS } from "../lib/constants";
import { inr } from "../lib/format";

const BUDGETS = [
  { label: "Any budget", value: "" },
  { label: "Under ₹8,000", value: "0-8000" },
  { label: "₹8,000 – ₹15,000", value: "8000-15000" },
  { label: "₹15,000 – ₹25,000", value: "15000-25000" },
  { label: "₹25,000 and above", value: "25000-" },
];

const LOCALITY_ORDER = [
  "Bhawarkua",
  "Vijay Nagar",
  "Rau",
  "Silicon City",
  "Nipania",
  "Palasia",
  "Rajendra Nagar",
  "Super Corridor",
  "Scheme 78",
];

const CATEGORIES = [
  { label: "PG & Hostels", sub: "Meals, Wi-Fi and a ready room", icon: "pg", types: ["PG", "Hostel"] },
  { label: "Single Rooms", sub: "A private space of your own", icon: "room", types: ["Single Room"] },
  { label: "Shared Flats", sub: "Split the rent, share the city", icon: "shared", types: ["Shared Flat"] },
  { label: "1 BHK", sub: "Compact and independent", icon: "one", types: ["1 BHK"] },
  { label: "2 BHK", sub: "Room for a family or flatmates", icon: "two", types: ["2 BHK"] },
  { label: "Independent Houses", sub: "Your own gate and terrace", icon: "house", types: ["Independent House"] },
];

const TRUST = [
  { icon: "pin", title: "Locality-based discovery", text: "Homes grouped by how Indore actually lives." },
  { icon: "wallet", title: "Transparent rental costs", text: "Deposit, brokerage and monthly extras, upfront." },
  { icon: "sparkles", title: "Personalised recommendations", text: "Matched to your commute, budget and lifestyle." },
];

export default function Home() {
  const navigate = useNavigate();
  const [meta, setMeta] = useState(null);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [locality, setLocality] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([api("/meta"), api("/properties?perPage=12&sort=recommended")])
      .then(([metaData, list]) => {
        if (!active) return;
        setMeta(metaData);
        // Keep the homepage gallery visually varied: one card per lead photo.
        const picked = [];
        const usedImages = new Set();
        for (const property of list.items) {
          if (picked.length === 4) break;
          if (!usedImages.has(property.image)) {
            picked.push(property);
            usedImages.add(property.image);
          }
        }
        for (const property of list.items) {
          if (picked.length === 4) break;
          if (!picked.includes(property)) picked.push(property);
        }
        setFeatured(picked);
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const localities = useMemo(() => {
    if (!meta) return [];
    return LOCALITY_ORDER.map((name) => meta.localities.find((l) => l.name === name)).filter(Boolean);
  }, [meta]);

  function runSearch(e) {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (locality) params.set("locality", locality);
    if (type) params.set("type", type);
    if (budget) {
      const [min, max] = budget.split("-");
      if (min) params.set("minRent", min);
      if (max) params.set("maxRent", max);
    }
    navigate(`/explore${params.toString() ? `?${params}` : ""}`);
  }

  function runSuggestion(item) {
    const params = new URLSearchParams();
    if (item.q) params.set("q", item.q);
    if (item.locality) params.set("locality", item.locality);
    navigate(`/explore?${params}`);
  }

  return (
    <>
      <section className="hero">
        <div className="hero__glow" aria-hidden="true" />
        <div className="container hero__grid">
          <div className="hero__copy reveal">
            <span className="pill pill--soft">
              <span className="pill__dot" />
              Indore's lifestyle-first rental marketplace
            </span>
            <h1>
              Your next home in Indore is <em>closer</em> than you think.
            </h1>
            <p className="hero__lede">
              Discover rental homes that match your budget, lifestyle and everyday needs — from a PG near SGSITS to a
              family flat in Nipania.
            </p>
            <div className="hero__ctas">
              <Link to="/smart-match" className="btn btn-primary btn-lg">
                Find My Perfect Match
                <Icon name="sparkles" size={18} />
              </Link>
              <Link to="/explore" className="btn btn-outline btn-lg">
                Explore properties
                <Icon name="arrow-right" size={17} />
              </Link>
            </div>
            <ul className="hero__trust">
              {TRUST.map((item) => (
                <li key={item.title}>
                  <span className="hero__trust-icon">
                    <Icon name={item.icon} size={16} />
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="hero__visual reveal reveal--delay">
            <div className="hero__image">
              <img src="/img/hero.jpg" alt="Sunlit living room of a modern Indore apartment" />
              <span className="hero__image-tag">
                <Icon name="pin" size={14} /> Bhawarkua, Indore
              </span>
            </div>

            <div className="float-card float-card--match">
              <MatchRing score={94} size={62} stroke={6} />
              <div>
                <strong>94% lifestyle match</strong>
                <span>Furnished PG · Wi-Fi · meals</span>
                <small>3 min walk from SGSITS</small>
              </div>
            </div>

            <div className="float-card float-card--verified">
              <span className="float-card__icon">
                <Icon name="shield-check" size={18} />
              </span>
              <div>
                <strong>Verified owners</strong>
                <span>Documents checked by our team</span>
              </div>
            </div>

            <div className="hero__stat">
              <span>10</span>
              <p>Indore localities, one thoughtful search</p>
            </div>
          </div>
        </div>

        <div className="container">
          <form className="search-panel" onSubmit={runSearch} aria-label="Search rental homes">
            <div className="search-panel__field">
              <label htmlFor="hero-locality">
                <Icon name="pin" size={15} /> Locality
              </label>
              <select id="hero-locality" value={locality} onChange={(e) => setLocality(e.target.value)}>
                <option value="">Anywhere in Indore</option>
                {meta?.localityOptions.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name} ({l.count})
                  </option>
                ))}
              </select>
            </div>
            <div className="search-panel__field">
              <label htmlFor="hero-type">
                <Icon name="home" size={15} /> Property type
              </label>
              <select id="hero-type" value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">All home types</option>
                {meta?.propertyTypes.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="search-panel__field">
              <label htmlFor="hero-budget">
                <Icon name="wallet" size={15} /> Monthly budget
              </label>
              <select id="hero-budget" value={budget} onChange={(e) => setBudget(e.target.value)}>
                {BUDGETS.map((b) => (
                  <option key={b.label} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary search-panel__btn">
              <Icon name="search" size={18} />
              Search properties
            </button>
          </form>

          <div className="hero__suggestions">
            <span>Popular right now:</span>
            {meta?.suggestedSearches.map((s) => (
              <button key={s.label} type="button" className="suggestion-chip" onClick={() => runSuggestion(s)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <SectionHeading
            eyebrow="Handpicked for you"
            title="Homes worth a second look"
            text="A few of the most-loved rentals on RentIndore this week — every one a demo listing you can explore end to end."
            action={
              <Link to="/explore" className="btn btn-ghost">
                View all homes <Icon name="arrow-right" size={16} />
              </Link>
            }
          />
          {loading ? (
            <div className="property-grid">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton skeleton--img" />
                  <div className="skeleton-card__body">
                    <div className="skeleton skeleton--line w40" />
                    <div className="skeleton skeleton--line w80" />
                    <div className="skeleton skeleton--line w60" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="property-grid">
              {featured.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section--grey">
        <div className="container">
          <SectionHeading
            eyebrow="Know your neighbourhood"
            title="Popular localities in Indore"
            text="From student streets to gated societies — pick the part of the city that fits your day."
            action={
              <Link to="/explore" className="btn btn-ghost">
                Browse all <Icon name="arrow-right" size={16} />
              </Link>
            }
          />
          <div className="locality-grid">
            {localities.map((loc, index) => (
              <Link
                to={`/explore?locality=${encodeURIComponent(loc.name)}`}
                key={loc.name}
                className={`locality-card ${index === 0 ? "locality-card--wide" : ""}`}
              >
                <img src={loc.image} alt={`${loc.name}, Indore`} loading="lazy" />
                <div className="locality-card__overlay" />
                <div className="locality-card__content">
                  <span className="locality-card__vibe">{loc.vibe}</span>
                  <h3>{loc.name}</h3>
                  <p>{loc.blurb}</p>
                  <span className="locality-card__rent">
                    Avg. {inr(loc.avgRent)}/mo
                    <Icon name="arrow-up-right" size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Find your format"
            title="What kind of home are you looking for?"
            text="Every format comes with its own cost structure and lifestyle — we'll help you weigh them honestly."
          />
          <div className="category-grid">
            {CATEGORIES.map((cat) => (
              <Link
                to={`/explore?type=${encodeURIComponent(cat.types.join(","))}`}
                key={cat.label}
                className="category-card"
              >
                <span className="category-card__icon">
                  <Icon name={cat.icon} size={24} />
                </span>
                <div>
                  <h3>{cat.label}</h3>
                  <p>{cat.sub}</p>
                </div>
                <Icon name="arrow-up-right" size={18} className="category-card__arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="match-promo">
        <div className="container match-promo__grid">
          <div className="match-promo__copy">
            <p className="eyebrow eyebrow--light">Smart Living Match</p>
            <h2>Not just a listing site. A match for how you actually live.</h2>
            <p>
              Tell us where you study or work, what you can spend and what matters on a normal Tuesday. We score every
              available home on six transparent factors and explain each recommendation.
            </p>
            <ul className="check-list">
              <li><Icon name="check" size={16} /> Budget fit, deposit limits and hidden monthly costs</li>
              <li><Icon name="check" size={16} /> Commute estimates to your college or workplace</li>
              <li><Icon name="check" size={16} /> Amenities you asked for — and what's missing</li>
              <li><Icon name="check" size={16} /> Furnishing and availability, scored openly</li>
            </ul>
            <Link to="/smart-match" className="btn btn-primary btn-lg">
              Start Smart Living Match
              <Icon name="arrow-right" size={17} />
            </Link>
            <p className="match-promo__note">
              Takes about 90 seconds. No account needed to see matches.
            </p>
          </div>

          <div className="match-promo__visual">
            <div className="match-demo">
              <div className="match-demo__head">
                <div>
                  <span className="match-demo__label">Your top match</span>
                  <h3>Student PG a 3-min walk from SGSITS</h3>
                  <p><Icon name="pin" size={13} /> Bhawarkua · ₹7,500/month</p>
                </div>
                <MatchRing score={94} size={78} stroke={7} />
              </div>
              <img src="/img/pg-room.jpg" alt="Furnished student PG room" className="match-demo__img" />
              <div className="match-demo__reasons">
                <span><Icon name="check" size={14} /> Fits your ₹10,000 budget</span>
                <span><Icon name="check" size={14} /> Wi-Fi and meals included</span>
                <span><Icon name="check" size={14} /> ~5 min demo commute to SGSITS</span>
              </div>
              <div className="match-demo__bars">
                <div><span>Budget</span><i style={{ width: "100%" }} /></div>
                <div><span>Location</span><i style={{ width: "92%" }} /></div>
                <div><span>Amenities</span><i style={{ width: "88%" }} /></div>
              </div>
            </div>
            <div className="match-demo__float">
              <Icon name="sparkles" size={17} />
              <span>6 weighted factors, fully explained</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container move-grid">
          <div className="move-media">
            <img src="/img/terrace.jpg" alt="Rooftop terrace in an Indore apartment at dusk" />
            <div className="move-media__card">
              <span className="move-media__icon"><Icon name="key" size={18} /></span>
              <div>
                <strong>Move-in ready, not move-in surprised</strong>
                <span>See the full first-month cost before you commit.</span>
              </div>
            </div>
          </div>
          <div className="move-copy">
            <p className="eyebrow">New to Indore?</p>
            <h2>Moving to Indore? Let's find your perfect place.</h2>
            <p className="move-copy__lede">
              A new city is already a lot. RentIndore gives you the local context that listings usually leave out —
              what a locality feels like, what the deposit really costs, and how long the commute actually takes.
            </p>
            <div className="benefit-list">
              {[
                ["pin", "Local, not generic", "Neighbourhood notes for Bhawarkua, Vijay Nagar, Rau and seven more Indore areas."],
                ["wallet", "No surprise costs", "Deposit, brokerage, maintenance and moving costs added up before you visit."],
                ["sparkles", "Matched to your routine", "Tell us your college or office and how long you'll travel."],
                ["shield-check", "Clear trust signals", "Verification states are shown honestly — never assumed."],
              ].map(([icon, title, text], i) => (
                <div className="benefit" key={title}>
                  <span className="benefit__num">0{i + 1}</span>
                  <span className="benefit__icon"><Icon name={icon} size={19} /></span>
                  <div>
                    <h4>{title}</h4>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/how-it-works" className="btn btn-outline">
              See how matching works <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cost-teaser">
            <div className="cost-teaser__copy">
              <Badge tone="teal" icon="wallet">True rental cost</Badge>
              <h2>Rent is not the whole story.</h2>
              <p>
                A ₹12,000 flat can ask for ₹60,000 before you get the keys. Our calculator adds deposit, brokerage,
                maintenance and moving costs so you can budget like a local.
              </p>
              <div className="cost-teaser__actions">
                <Link to="/calculator" className="btn btn-primary">
                  Calculate my move-in cost <Icon name="arrow-right" size={16} />
                </Link>
                <span className="cost-teaser__hint">Compare up to 3 homes side by side.</span>
              </div>
            </div>
            <div className="cost-teaser__panel">
              <div className="cost-row">
                <span>Monthly rent</span><strong>₹12,000</strong>
              </div>
              <div className="cost-row">
                <span>Security deposit (2 months)</span><strong>₹24,000</strong>
              </div>
              <div className="cost-row">
                <span>Brokerage</span><strong>₹6,000</strong>
              </div>
              <div className="cost-row">
                <span>Moving & setup</span><strong>₹4,500</strong>
              </div>
              <div className="cost-row cost-row--total">
                <span>Total to move in</span><strong>₹46,500</strong>
              </div>
              <p className="cost-teaser__disclaimer">Illustrative example, not a specific listing.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="owner-cta">
            <div className="owner-cta__copy">
              <p className="eyebrow eyebrow--light">For property owners</p>
              <h2>Have a property to rent? Find your next tenant with RentIndore.</h2>
              <p>
                List your PG, flat or independent house, see how many renters save it, and respond to visit requests
                from one calm dashboard. Free during our Indore launch.
              </p>
              <div className="owner-cta__actions">
                <Link to="/register?role=owner" className="btn btn-primary btn-lg">
                  List your property <Icon name="plus" size={17} />
                </Link>
                <Link to="/owner" className="btn btn-ghost-light btn-lg">
                  Owner dashboard <Icon name="arrow-right" size={16} />
                </Link>
              </div>
              <div className="owner-cta__stats">
                <div><strong>8 min</strong><span>Average setup time</span></div>
                <div><strong>Free</strong><span>During launch</span></div>
                <div><strong>You decide</strong><span>Who visits</span></div>
              </div>
            </div>
            <div className="owner-cta__media">
              <img src="/img/independent-house.jpg" alt="Independent family house available for rent" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
