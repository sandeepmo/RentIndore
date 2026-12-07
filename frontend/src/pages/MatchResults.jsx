import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Icon } from "../components/Icons";
import RequestVisitModal from "../components/RequestVisitModal";
import { Badge, EmptyState, LoadingBlock, MatchRing } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, AMENITY_LABELS, MATCH_CRITERIA } from "../lib/constants";
import { classNames, inr } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";
import { useToast } from "../context/ToastContext";

function MatchBreakdown({ match }) {
  return (
    <div className="breakdown">
      {MATCH_CRITERIA.map((c) => {
        const value = match.breakdown[c.key] ?? 0;
        return (
          <div key={c.key} className="breakdown__row">
            <span>{c.label}</span>
            <div className="breakdown__track">
              <span style={{ width: `${(value / c.weight) * 100}%` }} />
            </div>
            <strong>{value}<small>/{c.weight}</small></strong>
          </div>
        );
      })}
    </div>
  );
}

export default function MatchResults() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toggle, ids, isCompared } = useCompare();
  const { notify } = useToast();

  const [prefs, setPrefs] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sort, setSort] = useState("match");
  const [visitProperty, setVisitProperty] = useState(null);
  const [savedIds, setSavedIds] = useState({});
  const [openBreakdown, setOpenBreakdown] = useState({});

  useEffect(() => {
    let active = true;
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem("rentindore_match") || "null");
    } catch {
      stored = null;
    }
    if (!stored) {
      setLoading(false);
      return () => {};
    }
    setPrefs(stored);
    api("/match", { method: "POST", body: stored })
      .then((res) => {
        if (!active) return;
        setData(res);
        const map = {};
        res.results.forEach((p) => {
          map[p.id] = Boolean(p.isSaved);
        });
        setSavedIds(map);
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => {
    if (!data) return [];
    const list = [...data.results];
    if (sort === "rent") list.sort((a, b) => a.rent - b.rent);
    if (sort === "commute") {
      list.sort((a, b) => (a.match?.commute?.minutes ?? 999) - (b.match?.commute?.minutes ?? 999));
    }
    return list;
  }, [data, sort]);

  const top = results[0];
  const rest = results.slice(1);

  async function save(property) {
    if (!user) {
      navigate("/login?next=/smart-match/results");
      return;
    }
    try {
      const res = await api(`/me/favorites/${property.id}`, { method: "POST" });
      setSavedIds((m) => ({ ...m, [property.id]: res.saved }));
      notify(res.message, res.saved ? "success" : "info");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function compare(property) {
    const res = toggle(property.id);
    if (res === "full") notify("Compare up to 3 homes at a time.", "info");
    else if (res === "added") notify("Added to comparison.", "success");
    else notify("Removed from comparison.", "info");
  }

  if (loading) return <LoadingBlock label="Scoring every available home for you…" />;

  if (!prefs) {
    return (
      <div className="container page">
        <EmptyState
          icon="sparkles"
          title="Let's find your match first"
          text="Answer five quick questions about your budget, commute and lifestyle — we'll rank homes and explain every score."
          action={<Link to="/smart-match" className="btn btn-primary">Start Smart Living Match</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page results-page">
      <div className="container">
        <header className="results-head">
          <div>
            <p className="eyebrow">Smart Living Match</p>
            <h1>Your best-matched homes in Indore.</h1>
            <p>
              {results.length} demo home{results.length === 1 ? "" : "s"} scored against your brief. Every percentage
              is calculated live from listing data — nothing is sponsored.
            </p>
          </div>
          <div className="results-head__actions">
            <Link to="/smart-match" className="btn btn-outline">
              <Icon name="sliders" size={16} /> Edit preferences
            </Link>
            {ids.length > 1 && (
              <Link to="/compare" className="btn btn-primary">
                <Icon name="compare" size={16} /> Compare {ids.length}
              </Link>
            )}
          </div>
        </header>

        <div className="prefs-strip">
          <div className="prefs-strip__item">
            <Icon name="pin" size={15} />
            <span>{prefs.localities?.join(" · ") || "Any locality"}</span>
          </div>
          <div className="prefs-strip__item">
            <Icon name="wallet" size={15} />
            <span>{inr(prefs.budgetMin)} – {inr(prefs.budgetMax)}/mo</span>
          </div>
          <div className="prefs-strip__item">
            <Icon name="clock" size={15} />
            <span>≤ {prefs.maxCommute} min to {prefs.landmark}</span>
          </div>
          <div className="prefs-strip__item">
            <Icon name="home" size={15} />
            <span>{prefs.types?.join(" · ") || "Any type"}</span>
          </div>
          <div className="prefs-strip__item">
            <Icon name="sparkles" size={15} />
            <span>{prefs.amenities?.length || 0} must-have amenities</span>
          </div>
        </div>

        <div className="results-toolbar">
          <div className="results-toolbar__left">
            <Badge tone="teal" icon="sparkles">Ranked by lifestyle fit</Badge>
            <span className="results-toolbar__note">Commute times are demo estimates.</span>
          </div>
          <label className="sort-select">
            <Icon name="sliders" size={15} />
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort matches">
              <option value="match">Best match first</option>
              <option value="rent">Lowest rent first</option>
              <option value="commute">Shortest demo commute</option>
            </select>
          </label>
        </div>

        {error ? (
          <EmptyState icon="alert" title="Couldn't score your matches" text={error} action={<button className="btn btn-primary" onClick={() => navigate(0)}>Try again</button>} />
        ) : results.length === 0 ? (
          <EmptyState
            icon="search"
            title="No homes match that brief yet"
            text="Try widening your budget or adding one more locality. Indore's inventory changes weekly."
            action={<Link to="/smart-match" className="btn btn-primary">Adjust preferences</Link>}
          />
        ) : (
          <>
            {top && (
              <article className="top-match">
                <div className="top-match__media">
                  <img src={top.image} alt={top.title} />
                  <span className="chip chip--match">Best overall match</span>
                  <span className="chip chip--demo">Demo listing</span>
                  <div className="top-match__ring">
                    <MatchRing score={top.match.score} size={104} stroke={8} label="match" />
                  </div>
                </div>
                <div className="top-match__body">
                  <div className="top-match__eyebrow">
                    <span>{top.match.label}</span>
                    <span className="dot-sep" />
                    <span>{top.locality}</span>
                    <span className="dot-sep" />
                    <span>{top.bhkLabel}</span>
                  </div>
                  <h2><Link to={`/property/${top.id}`}>{top.title}</Link></h2>
                  <p className="top-match__price">
                    {inr(top.rent)}<span>/month</span>
                    <small>{inr(top.deposit)} deposit · {top.furnishing}</small>
                  </p>

                  <div className="match-reasons">
                    {top.match.reasons.map((reason) => (
                      <span key={reason}><Icon name="check" size={14} /> {reason}</span>
                    ))}
                    {top.match.warnings.map((w) => (
                      <span key={w} className="is-warning"><Icon name="alert" size={14} /> {w}</span>
                    ))}
                  </div>

                  <div className="top-match__amenities">
                    {top.amenities.slice(0, 6).map((a) => (
                      <span key={a} className="amenity-pill">
                        <Icon name={AMENITY_ICONS[a] || "check"} size={13} /> {AMENITY_LABELS[a] || a}
                      </span>
                    ))}
                  </div>

                  <div className="top-match__grid">
                    <MatchBreakdown match={top.match} />
                    <div className="top-match__side">
                      <div className="commute-badge">
                        <Icon name="clock" size={17} />
                        <div>
                          <strong>{top.match.commute ? top.match.commute.label : "Commute not set"}</strong>
                          <span>to {prefs.landmark} · demo estimate</span>
                        </div>
                      </div>
                      <div className="top-match__actions">
                        <Link to={`/property/${top.id}`} className="btn btn-primary">
                          View home <Icon name="arrow-right" size={15} />
                        </Link>
                        <button type="button" className="btn btn-outline" onClick={() => setVisitProperty(top)}>
                          <Icon name="calendar" size={15} /> Request visit
                        </button>
                      </div>
                      <div className="top-match__mini-actions">
                        <button type="button" className={classNames("link-btn", savedIds[top.id] && "is-saved")} onClick={() => save(top)}>
                          <Icon name="heart" size={14} /> {savedIds[top.id] ? "Saved" : "Save"}
                        </button>
                        <button type="button" className="link-btn" onClick={() => compare(top)}>
                          <Icon name="compare" size={14} /> {isCompared(top.id) ? "In comparison" : "Compare"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            )}

            <div className="results-list-head">
              <h2>Other homes that fit your life</h2>
              <span>{rest.length} more ranked result{rest.length === 1 ? "" : "s"}</span>
            </div>

            <div className="match-list">
              {rest.map((property) => (
                <article key={property.id} className="match-card">
                  <Link to={`/property/${property.id}`} className="match-card__media">
                    <img src={property.image} alt={property.title} loading="lazy" />
                    <span className="chip chip--demo">Demo</span>
                    <div className="match-card__ring">
                      <MatchRing score={property.match.score} size={64} stroke={5} />
                    </div>
                  </Link>
                  <div className="match-card__body">
                    <div className="match-card__head">
                      <div>
                        <span className="match-card__label">{property.match.label}</span>
                        <h3><Link to={`/property/${property.id}`}>{property.title}</Link></h3>
                        <p className="match-card__loc">
                          <Icon name="pin" size={13} /> {property.locality} · {property.bhkLabel} · {property.furnishing}
                        </p>
                      </div>
                      <div className="match-card__price">
                        {inr(property.rent)}<span>/mo</span>
                      </div>
                    </div>

                    <div className="match-reasons match-reasons--compact">
                      {property.match.reasons.slice(0, 2).map((r) => (
                        <span key={r}><Icon name="check" size={13} /> {r}</span>
                      ))}
                      {property.match.warnings.slice(0, 1).map((w) => (
                        <span key={w} className="is-warning"><Icon name="alert" size={13} /> {w}</span>
                      ))}
                    </div>

                    <div className="match-card__footer">
                      <div className="match-card__stats">
                        {property.match.commute && (
                          <span><Icon name="clock" size={14} /> {property.match.commute.label} to {prefs.landmark}</span>
                        )}
                        <span><Icon name="wallet" size={14} /> {inr(property.deposit)} deposit</span>
                      </div>
                      <div className="match-card__actions">
                        <button
                          type="button"
                          className="icon-btn icon-btn--outline"
                          onClick={() => setOpenBreakdown((m) => ({ ...m, [property.id]: !m[property.id] }))}
                          aria-label="Show match breakdown"
                          title="Why this score?"
                        >
                          <Icon name="chart" size={16} />
                        </button>
                        <button type="button" className="icon-btn icon-btn--outline" onClick={() => compare(property)} aria-label="Compare">
                          <Icon name="compare" size={16} />
                        </button>
                        <button type="button" className="icon-btn icon-btn--outline" onClick={() => save(property)} aria-label="Save">
                          <Icon name="heart" size={16} />
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => setVisitProperty(property)}>
                          Request visit
                        </button>
                      </div>
                    </div>

                    {openBreakdown[property.id] && (
                      <div className="match-card__breakdown">
                        <MatchBreakdown match={property.match} />
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div className="weights-note">
              <Icon name="info" size={17} />
              <div>
                <strong>How the score works</strong>
                <p>
                  Budget 25% · Location & commute 25% · Amenities 20% · Property type 15% · Furnishing 10% ·
                  Availability 5%. Scores reflect listing data, not payment. Availability and verification are demo
                  states.
                </p>
              </div>
              <Link to="/how-it-works" className="link-btn">Details <Icon name="arrow-right" size={13} /></Link>
            </div>
          </>
        )}
      </div>

      <RequestVisitModal
        open={Boolean(visitProperty)}
        onClose={() => setVisitProperty(null)}
        property={visitProperty}
      />
    </div>
  );
}
