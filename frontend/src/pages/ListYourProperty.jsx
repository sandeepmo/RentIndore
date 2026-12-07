import { Link } from "react-router-dom";

import { Icon } from "../components/Icons";
import { Badge } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function ListYourProperty() {
  const { user } = useAuth();
  const ownerHref = user?.role === "owner" ? "/owner?new=1" : "/register?role=owner";

  return (
    <div className="page owner-page">
      <section className="owner-hero">
        <div className="container owner-hero__grid">
          <div>
            <Badge tone="teal" icon="building">For property owners</Badge>
            <h1>Your empty flat deserves the right tenant, not just any tenant.</h1>
            <p>
              List your PG, flat or independent house on RentIndore. Reach renters whose budget, locality and lifestyle
              already fit — and decide who gets to visit.
            </p>
            <div className="owner-hero__ctas">
              <Link to={ownerHref} className="btn btn-primary btn-lg">
                List your property <Icon name="plus" size={17} />
              </Link>
              <Link to="/owner" className="btn btn-outline btn-lg">
                Open owner dashboard
              </Link>
            </div>
            <p className="owner-hero__note">
              <Icon name="info" size={14} /> Free during the Indore launch. No commission on rent in this demo.
            </p>
          </div>
          <div className="owner-hero__media">
            <img src="/img/independent-house.jpg" alt="Independent Indore house available for rent" />
            <div className="owner-hero__float">
              <span className="owner-hero__float-icon"><Icon name="eye" size={18} /></span>
              <div>
                <strong>142 views this week</strong>
                <span>12 saves · 4 visit requests</span>
              </div>
            </div>
            <div className="owner-hero__float owner-hero__float--top">
              <span className="owner-hero__float-icon"><Icon name="shield-check" size={18} /></span>
              <div>
                <strong>Verified owner</strong>
                <span>Build renter confidence</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading section-heading--center">
            <div>
              <p className="eyebrow">Why list with RentIndore</p>
              <h2>Better-qualified renters, less back-and-forth.</h2>
            </div>
          </div>
          <div className="owner-benefits">
            {[
              ["sparkles", "Matched demand", "Your listing appears to renters whose budget and locality preferences already fit."],
              ["calendar", "Visit requests you control", "Accept, decline or propose another time. No phone number published."],
              ["chart", "Listing performance", "See views, saves and inquiries for every property in one place."],
              ["shield-check", "Verification that means something", "Submit documents for review and display an honest verification state."],
              ["wallet", "Transparent costs", "Renters see deposit and move-in costs upfront, so fewer conversations go nowhere."],
              ["pin", "Locality context", "Your home is shown alongside the schools, offices and transit that renters care about."],
            ].map(([icon, title, text]) => (
              <article key={title} className="owner-benefit">
                <span className="owner-benefit__icon"><Icon name={icon} size={21} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--grey">
        <div className="container owner-steps">
          <div className="owner-steps__copy">
            <p className="eyebrow">Getting listed</p>
            <h2>From empty flat to accepted visit in three steps.</h2>
            <p>
              The owner dashboard is designed to be usable on a phone, between other work — not another full-time job.
            </p>
            <div className="owner-steps__list">
              {[
                ["Create an owner account", "Pick “List a property” when you sign up. It takes under a minute."],
                ["Add your listing", "Rent, deposit, amenities, house rules and photographs — with a live preview."],
                ["Respond to requests", "Approve visits, answer inquiries and mark the home rented when it's gone."],
              ].map(([title, text], i) => (
                <div key={title} className="owner-step">
                  <span>{i + 1}</span>
                  <div>
                    <h4>{title}</h4>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to={ownerHref} className="btn btn-primary">
              Start listing <Icon name="arrow-right" size={16} />
            </Link>
          </div>
          <div className="owner-preview">
            <div className="owner-preview__bar">
              <span className="owner-preview__dots"><i /><i /><i /></span>
              <span>Owner dashboard · demo</span>
            </div>
            <div className="owner-preview__body">
              <div className="owner-preview__stats">
                <div><span>Views</span><strong>1,284</strong><small>+18% this week</small></div>
                <div><span>Saves</span><strong>42</strong><small>9 new</small></div>
                <div><span>Visits</span><strong>7</strong><small>2 pending</small></div>
              </div>
              <div className="owner-preview__chart" aria-hidden="true">
                {[38, 52, 44, 66, 58, 78, 72, 88, 81, 96].map((h, i) => (
                  <span key={i} style={{ height: `${h}%` }} />
                ))}
              </div>
              <div className="owner-preview__row">
                <img src="/img/living-2bhk.jpg" alt="" />
                <div>
                  <strong>Sunlit 2 BHK off Vijay Nagar Square</strong>
                  <span>₹21,000/mo · 1 visit request</span>
                </div>
                <span className="badge badge--green">Live</span>
              </div>
              <div className="owner-preview__row">
                <img src="/img/pg-room.jpg" alt="" />
                <div>
                  <strong>Student PG a 3-min walk from SGSITS</strong>
                  <span>₹7,500/mo · 3 visit requests</span>
                </div>
                <span className="badge badge--green">Live</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="owner-faq">
            <div>
              <p className="eyebrow">Owner questions</p>
              <h2>Before you list</h2>
            </div>
            <div className="owner-faq__list">
              <details>
                <summary>Is it really free?</summary>
                <p>Yes in this demo and during the concept's Indore launch. There is no payment integration and no commission is deducted anywhere in this application.</p>
              </details>
              <details>
                <summary>Who can see my phone number?</summary>
                <p>No phone number is displayed on listings. Visit requests appear in your owner dashboard, and you choose whether to accept them. In this demo, everything stays in the local demo database.</p>
              </details>
              <details>
                <summary>How does verification work?</summary>
                <p>In the full product, you'd upload identity and ownership documents for the trust & safety team to review. In this demo you can ask an admin (demo login) to mark documents verified and see the badge update.</p>
              </details>
              <details>
                <summary>Can I mark a property as rented?</summary>
                <p>Yes. From your listings, use “Mark as rented”. It immediately stops appearing as available to renters, and you can switch it back on later.</p>
              </details>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Have a property to rent in Indore?</h2>
              <p>List it today and meet tenants who already fit the home.</p>
            </div>
            <div className="cta-band__actions">
              <Link to={ownerHref} className="btn btn-primary btn-lg">
                List your property <Icon name="plus" size={17} />
              </Link>
              <Link to="/register?role=owner" className="btn btn-ghost-light btn-lg">Create owner account</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
