import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { Icon } from "../components/Icons";
import { Badge, EmptyState, LoadingBlock, MatchRing } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, AMENITY_LABELS } from "../lib/constants";
import { classNames, inr } from "../lib/format";
import { useCompare } from "../context/CompareContext";

export default function Compare() {
  const { ids, remove, clear } = useCompare();
  const [items, setItems] = useState([]);
  const [matches, setMatches] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!ids.length) {
      setItems([]);
      setLoading(false);
      return () => {};
    }
    setLoading(true);
    setError("");

    Promise.all([
      api(`/properties/compare?ids=${ids.join(",")}`),
      (async () => {
        try {
          const prefs = JSON.parse(localStorage.getItem("rentindore_match") || "null");
          if (!prefs) return null;
          return await api("/match", { method: "POST", body: prefs });
        } catch {
          return null;
        }
      })(),
    ])
      .then(([list, matchData]) => {
        if (!active) return;
        setItems(list.items);
        if (matchData) {
          const map = {};
          matchData.results.forEach((p) => {
            map[p.id] = p.match;
          });
          setMatches(map);
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [ids]);

  const metrics = useMemo(() => {
    if (!items.length) return null;
    // A move-in total is only meaningful when every component is published.
    const moveIn = (p) => {
      const parts = [p.rent, p.deposit, p.brokerage, p.maintenance];
      return parts.some((value) => value == null) ? null : parts.reduce((sum, value) => sum + value, 0);
    };
    const deposits = items.map((p) => p.deposit).filter((value) => value != null);
    const moveIns = items.map(moveIn).filter((value) => value != null);
    return {
      bestRent: Math.min(...items.map((p) => p.rent)),
      bestDeposit: deposits.length ? Math.min(...deposits) : null,
      bestMoveIn: moveIns.length ? Math.min(...moveIns) : null,
      bestArea: Math.max(...items.map((p) => p.areaSqft || 0)),
      bestAmenities: Math.max(...items.map((p) => p.amenities.length)),
      bestMatch: Math.max(...items.map((p) => matches[p.id]?.score || 0)),
      moveIn,
    };
  }, [items, matches]);

  const amenityUnion = useMemo(() => {
    const set = new Set();
    items.forEach((p) => p.amenities.forEach((a) => set.add(a)));
    return Array.from(set);
  }, [items]);

  if (loading) return <LoadingBlock label="Building your comparison…" />;

  return (
    <div className="page compare-page">
      <div className="container">
        <header className="page-head">
          <div>
            <p className="eyebrow">Compare homes</p>
            <h1>Your shortlist, side by side.</h1>
            <p className="page-head__text">
              Rent, deposit, move-in cost, amenities and your personal match — side by side, with the best value
              highlighted.
            </p>
          </div>
          <div className="page-head__actions">
            {ids.length > 0 && (
              <button type="button" className="btn btn-ghost" onClick={clear}>
                <Icon name="trash" size={15} /> Clear comparison
              </button>
            )}
            <Link to="/explore" className="btn btn-outline">
              <Icon name="plus" size={15} /> Add homes
            </Link>
          </div>
        </header>

        {error ? (
          <EmptyState icon="alert" title="Couldn't load the comparison" text={error} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="compare"
            title="Nothing to compare yet"
            text="Open any property and tap Compare, or use the compare icon on a property card. You can add up to three homes."
            action={<Link to="/explore" className="btn btn-primary">Explore homes</Link>}
          />
        ) : (
          <>
            <div className="compare-note">
              <Icon name="info" size={15} />
              {matches[items[0]?.id]
                ? "Match scores use your saved Smart Match preferences."
                : "Complete Smart Match to see personal match scores in this comparison."}
              {!matches[items[0]?.id] && <Link to="/smart-match" className="link-btn">Start now</Link>}
            </div>

            <div className="table-wrap compare-wrap">
              <table className="compare-table compare-table--detail">
                <thead>
                  <tr>
                    <th className="compare-label-col">Compare</th>
                    {items.map((p) => (
                      <th key={p.id}>
                        <div className="compare-home">
                          <Link to={`/property/${p.id}`} className="compare-home__media">
                            <img src={p.image} alt={p.title} />
                            <span className={classNames("chip", p.verificationStatus === "verified" ? "chip--match" : "chip--demo")}>
                              {p.verificationStatus === "verified" ? "Verified" : "Verification pending"}
                            </span>
                          </Link>
                          <div className="compare-home__body">
                            <Link to={`/property/${p.id}`}><strong>{p.title}</strong></Link>
                            <span><Icon name="pin" size={12} /> {p.locality}</span>
                            <button type="button" className="link-btn" onClick={() => remove(p.id)}>
                              <Icon name="close" size={12} /> Remove
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}
                    {items.length < 3 && (
                      <th className="compare-add">
                        <Link to="/explore" className="compare-add__btn">
                          <Icon name="plus" size={20} />
                          <span>Add another home</span>
                        </Link>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th>Monthly rent</th>
                    {items.map((p) => (
                      <td key={p.id} className={classNames(p.rent === metrics.bestRent && "is-best")}>
                        <strong>{inr(p.rent)}</strong>
                        {p.rent === metrics.bestRent && <span className="best-tag">Lowest</span>}
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Security deposit</th>
                    {items.map((p) => (
                      <td key={p.id} className={classNames(p.deposit != null && p.deposit === metrics.bestDeposit && "is-best")}>
                        {p.deposit == null ? <span className="muted">Not listed</span> : inr(p.deposit)}
                        {p.deposit != null && p.deposit === metrics.bestDeposit && <span className="best-tag">Lowest</span>}
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Total move-in</th>
                    {items.map((p) => {
                      const total = metrics.moveIn(p);
                      return (
                        <td key={p.id} className={classNames(total != null && total === metrics.bestMoveIn && "is-best")}>
                          {total == null ? (
                            <span className="muted">Not listed</span>
                          ) : (
                            <>
                              <strong>{inr(total)}</strong>
                              {total === metrics.bestMoveIn && <span className="best-tag">Lowest</span>}
                            </>
                          )}
                        </td>
                      );
                    })}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Locality</th>
                    {items.map((p) => <td key={p.id}>{p.locality}</td>)}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Home type</th>
                    {items.map((p) => <td key={p.id}>{p.bhkLabel}</td>)}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Furnishing</th>
                    {items.map((p) => <td key={p.id}>{p.furnishing}</td>)}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Area</th>
                    {items.map((p) => (
                      <td key={p.id} className={classNames((p.areaSqft || 0) === metrics.bestArea && "is-best")}>
                        {p.areaSqft} sq ft
                        {(p.areaSqft || 0) === metrics.bestArea && <span className="best-tag">Largest</span>}
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Availability</th>
                    {items.map((p) => (
                      <td key={p.id}>
                        {p.isAvailable === true && <Badge tone="green" dot>Available</Badge>}
                        {p.isAvailable === false && <Badge tone="red" dot>Rented</Badge>}
                        {p.isAvailable == null && <Badge tone="grey" dot>Unknown</Badge>}
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Smart Match</th>
                    {items.map((p) => {
                      const match = matches[p.id];
                      return (
                        <td key={p.id} className={classNames(match && match.score === metrics.bestMatch && "is-best")}>
                          {match ? (
                            <div className="compare-match">
                              <MatchRing score={match.score} size={54} stroke={5} />
                              {match.score === metrics.bestMatch && <span className="best-tag">Best fit</span>}
                            </div>
                          ) : (
                            <Link to="/smart-match" className="link-btn">Unlock score</Link>
                          )}
                        </td>
                      );
                    })}
                    {items.length < 3 && <td />}
                  </tr>
                  <tr>
                    <th>Amenities</th>
                    {items.map((p) => (
                      <td key={p.id} className={classNames(p.amenities.length === metrics.bestAmenities && "is-best")}>
                        <span className="compare-amenity-count">
                          {p.amenities.length} included
                          {p.amenities.length === metrics.bestAmenities && <span className="best-tag">Most</span>}
                        </span>
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                  {amenityUnion.map((key) => (
                    <tr key={key} className="compare-amenity-row">
                      <th>
                        <Icon name={AMENITY_ICONS[key] || "check"} size={14} /> {AMENITY_LABELS[key] || key}
                      </th>
                      {items.map((p) => (
                        <td key={p.id}>
                          {p.amenities.includes(key) ? (
                            <span className="amenity-yes"><Icon name="check" size={14} /></span>
                          ) : (
                            <span className="amenity-no">—</span>
                          )}
                        </td>
                      ))}
                      {items.length < 3 && <td />}
                    </tr>
                  ))}
                  <tr>
                    <th />
                    {items.map((p) => (
                      <td key={p.id}>
                        <Link to={`/property/${p.id}`} className="btn btn-primary btn-sm btn-block">View home</Link>
                      </td>
                    ))}
                    {items.length < 3 && <td />}
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="fine-print compare-disclaimer">
              <Icon name="info" size={13} /> Comparison uses demo listing data. Commute estimates depend on the college
              or workplace saved in Smart Match. Always visit and verify before paying.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
