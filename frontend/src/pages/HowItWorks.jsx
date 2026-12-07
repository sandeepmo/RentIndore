import { useState } from "react";
import { Link } from "react-router-dom";

import { Icon } from "../components/Icons";
import { Badge, MatchRing } from "../components/ui";
import { MATCH_CRITERIA } from "../lib/constants";
import { classNames } from "../lib/format";

const FAQS = [
  {
    q: "How does Smart Living Match actually score homes?",
    a: "Every available listing is compared with your brief across six weighted factors: budget fit (25%), location and demo commute (25%), amenities (20%), property type (15%), furnishing (10%) and availability (5%). You can open “why this score” on any result to see each factor's contribution. Nothing is sponsored or paid for.",
  },
  {
    q: "Are the commute times real?",
    a: "No. RentIndore does not have live routing or traffic data, so every travel time is a demo estimate based on straight-line distance between the locality and your chosen college or workplace. Treat them as a rough comparison, not a promise.",
  },
  {
    q: "Are owners and documents verified?",
    a: "This is a demonstration product. Verification badges are demo states stored in the demo database, and an admin can flip them. On a real deployment, an owner would only be marked verified after RentIndore reviewed identity and ownership documents. Never rely on a badge alone — always check documents yourself.",
  },
  {
    q: "What does a visit request do?",
    a: "It creates a visit request in the demo database and notifies the listing's demo owner. Sign in as the owner to accept, decline or propose another time, then sign back in as the customer to see the confirmation. No real appointment or message is sent.",
  },
  {
    q: "Does RentIndore charge renters or owners?",
    a: "In this demo, nothing is charged and no payment flow exists. The product concept is free for renters, with owners listing free during the Indore launch.",
  },
  {
    q: "How is my data handled?",
    a: "This demo stores accounts, saved homes and visit requests in a local SQLite database on the machine running the app. Passwords are hashed. There is no third-party analytics or advertising.",
  },
];

export default function HowItWorks() {
  const [open, setOpen] = useState(0);

  return (
    <div className="page how-page">
      <section className="how-hero">
        <div className="container how-hero__grid">
          <div>
            <Badge tone="teal" icon="sparkles">How RentIndore works</Badge>
            <h1>A rental experience built around your life, not a listing database.</h1>
            <p>
              Tell us how you live, see homes ranked with reasons, understand the full cost, and request a visit — all
              in one calm flow.
            </p>
            <div className="how-hero__ctas">
              <Link to="/smart-match" className="btn btn-primary btn-lg">
                Start Smart Living Match <Icon name="sparkles" size={17} />
              </Link>
              <Link to="/explore" className="btn btn-outline btn-lg">Browse homes</Link>
            </div>
          </div>
          <div className="how-hero__card">
            <div className="how-hero__card-head">
              <div>
                <span>Your top match</span>
                <strong>2 BHK near Vijay Nagar</strong>
              </div>
              <MatchRing score={91} size={74} stroke={6} />
            </div>
            <div className="how-hero__card-body">
              {MATCH_CRITERIA.map((c) => (
                <div key={c.key} className="how-score-row">
                  <span>{c.label}</span>
                  <div><i style={{ width: `${70 + (c.weight % 25)}%` }} /></div>
                  <strong>{c.weight}%</strong>
                </div>
              ))}
            </div>
            <p className="how-hero__card-note">Weighted, explained and never sponsored.</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading section-heading--center">
            <div>
              <p className="eyebrow">Three steps</p>
              <h2>From “where do I even start?” to a visit request.</h2>
            </div>
          </div>
          <div className="how-steps">
            {[
              {
                n: "01",
                icon: "sparkles",
                title: "Tell us your brief",
                text: "Localities, college or workplace, commute limit, budget, deposit ceiling, property type, must-have amenities and lifestyle. It takes about 90 seconds.",
                link: { to: "/smart-match", label: "Start matching" },
              },
              {
                n: "02",
                icon: "chart",
                title: "See homes ranked with reasons",
                text: "Every home gets a transparent score with a factor-by-factor breakdown, plus plain-language reasons and honest warnings about what doesn't fit.",
                link: { to: "/smart-match/results", label: "See a sample result" },
              },
              {
                n: "03",
                icon: "calendar",
                title: "Check the true cost, then visit",
                text: "Add up deposit, brokerage and setup costs, compare up to three homes, and send a visit request. The owner accepts, declines or proposes another time.",
                link: { to: "/calculator", label: "Open the calculator" },
              },
            ].map((step) => (
              <article key={step.n} className="how-step">
                <div className="how-step__top">
                  <span className="how-step__num">{step.n}</span>
                  <span className="how-step__icon"><Icon name={step.icon} size={22} /></span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <Link to={step.link.to} className="link-btn">
                  {step.link.label} <Icon name="arrow-right" size={13} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--grey">
        <div className="container">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Transparent by design</p>
              <h2>Six factors. Fixed weights. No black box.</h2>
              <p className="section-heading__text">
                The same algorithm runs for every home, and every result shows exactly where its points came from.
              </p>
            </div>
          </div>
          <div className="weights-grid">
            {MATCH_CRITERIA.map((c) => (
              <div key={c.key} className="weight-card">
                <div className="weight-card__top">
                  <span>{c.label}</span>
                  <strong>{c.weight}%</strong>
                </div>
                <div className="weight-card__track"><span style={{ width: `${c.weight * 4}%` }} /></div>
                <p>
                  {c.key === "budget" && "Rent within range scores highest; deposits above your ceiling reduce the score."}
                  {c.key === "location" && "Preferred localities score highest, with demo commute time to your landmark."}
                  {c.key === "amenities" && "The share of your must-have amenities the listing actually includes."}
                  {c.key === "type" && "Exact property type first, close alternatives partially credited."}
                  {c.key === "furnishing" && "Matches your furnished preference, with semi-furnished in between."}
                  {c.key === "availability" && "Currently available homes score full points."}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container trust-explain">
          <div className="trust-explain__copy">
            <p className="eyebrow">Trust, stated plainly</p>
            <h2>Badges only mean something if they're earned.</h2>
            <p>
              RentIndore shows verification states honestly instead of decorating every listing with a checkmark.
              Nothing in this demo has been genuinely verified — these are the three states you'll see.
            </p>
            <Link to="/explore" className="btn btn-outline">See listings <Icon name="arrow-right" size={15} /></Link>
          </div>
          <div className="trust-badge-list">
            <div className="trust-badge-card">
              <Badge tone="green" icon="shield-check">Verified</Badge>
              <p>Owner identity and ownership documents were reviewed by RentIndore. In this demo, a stored demo state.</p>
            </div>
            <div className="trust-badge-card">
              <Badge tone="amber" dot>Verification pending</Badge>
              <p>The owner submitted details, but identity or documents haven't been checked yet. Proceed carefully.</p>
            </div>
            <div className="trust-badge-card">
              <Badge tone="grey" dot>Not verified</Badge>
              <p>No verification attempted. Visit the home and check documents before any payment.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--grey">
        <div className="container faq-layout">
          <div className="faq-head">
            <p className="eyebrow">Questions</p>
            <h2>Things people ask before they trust a rental site.</h2>
            <p>If something isn't clear, this demo is designed to show its work rather than hide it.</p>
          </div>
          <div className="faq-list">
            {FAQS.map((faq, i) => (
              <div key={faq.q} className={classNames("faq", open === i && "is-open")}>
                <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                  <span>{faq.q}</span>
                  <Icon name={open === i ? "minus" : "plus"} size={18} />
                </button>
                {open === i && <p>{faq.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Ready to find your place in Indore?</h2>
              <p>Start with your lifestyle. We'll do the ranking and show you why.</p>
            </div>
            <div className="cta-band__actions">
              <Link to="/smart-match" className="btn btn-primary btn-lg">Find my match <Icon name="sparkles" size={17} /></Link>
              <Link to="/register" className="btn btn-ghost-light btn-lg">Create an account</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
