import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import { Badge } from "../components/ui";
import { api } from "../lib/api";
import { classNames, inr } from "../lib/format";
import { useCountUp } from "../lib/useCountUp";
import { useToast } from "../context/ToastContext";

const FIELDS = [
  { key: "rent", label: "Monthly rent", hint: "What the owner asks for each month", required: true },
  { key: "deposit", label: "Security deposit", hint: "Usually 2–3 months of rent in Indore" },
  { key: "brokerage", label: "Brokerage", hint: "One-time agent fee, if any" },
  { key: "maintenance", label: "Monthly maintenance", hint: "Society or building upkeep" },
  { key: "moving", label: "Moving expenses", hint: "Transport, packing, setup" },
  { key: "other", label: "Other charges", hint: "Paint, cleaning, registration, etc." },
];

function AnimatedAmount({ value, className }) {
  const display = useCountUp(value);
  return <span className={className}>{inr(display)}</span>;
}

export default function Calculator() {
  const [params] = useSearchParams();
  const { notify } = useToast();
  const [costs, setCosts] = useState({
    rent: Number(params.get("rent")) || 12000,
    deposit: Number(params.get("deposit")) || 24000,
    brokerage: Number(params.get("brokerage")) || 6000,
    maintenance: Number(params.get("maintenance")) || 1000,
    moving: 4000,
    other: 0,
  });
  const [properties, setProperties] = useState([]);
  const [selected, setSelected] = useState([]);
  const [pickId, setPickId] = useState("");

  useEffect(() => {
    api("/properties?perPage=48&sort=rent_asc")
      .then((data) => setProperties(data.items))
      .catch(() => {});
  }, []);

  const totals = useMemo(() => {
    const moveIn = costs.rent + costs.deposit + costs.brokerage + costs.maintenance + costs.moving + costs.other;
    const monthly = costs.rent + costs.maintenance;
    const yearOne = costs.rent * 12 + costs.maintenance * 12 + costs.brokerage + costs.moving + costs.other;
    return { moveIn, monthly, yearOne, depositShare: moveIn ? Math.round((costs.deposit / moveIn) * 100) : 0 };
  }, [costs]);

  const animatedMoveIn = useCountUp(totals.moveIn);
  const animatedMonthly = useCountUp(totals.monthly);
  const animatedYear = useCountUp(totals.yearOne);

  const breakdown = [
    { key: "rent", label: "First month's rent", value: costs.rent, color: "var(--teal)" },
    { key: "deposit", label: "Security deposit", value: costs.deposit, color: "var(--navy)" },
    { key: "brokerage", label: "Brokerage", value: costs.brokerage, color: "var(--teal-dark)" },
    { key: "maintenance", label: "Maintenance", value: costs.maintenance, color: "var(--amber)" },
    { key: "moving", label: "Moving & setup", value: costs.moving, color: "var(--plum)" },
    { key: "other", label: "Other", value: costs.other, color: "var(--muted)" },
  ].filter((item) => item.value > 0);

  let angle = 0;
  const gradientStops = breakdown.map((item) => {
    const start = angle;
    angle += (item.value / Math.max(totals.moveIn, 1)) * 100;
    return `${item.color} ${start}% ${angle}%`;
  });

  function update(key, value) {
    setCosts((c) => ({ ...c, [key]: Math.max(0, Number(value) || 0) }));
  }

  function reset() {
    setCosts({ rent: 12000, deposit: 24000, brokerage: 6000, maintenance: 1000, moving: 4000, other: 0 });
    notify("Calculator reset to the example values.", "info");
  }

  function addProperty() {
    const property = properties.find((p) => String(p.id) === String(pickId));
    if (!property) return;
    if (selected.some((p) => p.id === property.id)) {
      notify("That home is already in your comparison.", "info");
      return;
    }
    if (selected.length >= 3) {
      notify("Compare up to 3 properties. Remove one first.", "info");
      return;
    }
    setSelected((list) => [...list, property]);
    setPickId("");
  }

  const comparison = selected.map((p) => ({
    ...p,
    moveIn: p.rent + p.deposit + p.brokerage + p.maintenance,
    monthly: p.rent + p.maintenance,
    yearOne: p.rent * 12 + p.maintenance * 12 + p.brokerage,
  }));
  const bestMoveIn = comparison.length ? Math.min(...comparison.map((c) => c.moveIn)) : 0;
  const bestMonthly = comparison.length ? Math.min(...comparison.map((c) => c.monthly)) : 0;

  return (
    <div className="page calculator-page">
      <div className="container">
        <header className="page-head page-head--center">
          <div>
            <Badge tone="teal" icon="wallet">True rental cost</Badge>
            <h1>Know what you'll actually pay before you move in.</h1>
            <p className="page-head__text">
              Rent is only one line on the bill. Add the deposit, brokerage, maintenance and moving costs to see your
              real move-in number — and compare homes honestly.
            </p>
          </div>
        </header>

        <div className="calc-layout">
          <section className="calc-inputs">
            <div className="calc-inputs__head">
              <h2>Your costs</h2>
              <button type="button" className="link-btn" onClick={reset}>Reset</button>
            </div>
            <div className="calc-fields">
              {FIELDS.map((field) => (
                <label key={field.key} className={classNames("calc-field", field.required && "calc-field--primary")}>
                  <span className="calc-field__label">
                    {field.label}
                    {field.hint && <small>{field.hint}</small>}
                  </span>
                  <span className="money-input">
                    <span>₹</span>
                    <input
                      type="number"
                      min="0"
                      step="500"
                      value={costs[field.key]}
                      onChange={(e) => update(field.key, e.target.value)}
                      aria-label={field.label}
                    />
                  </span>
                </label>
              ))}
            </div>
            <div className="calc-inputs__note">
              <Icon name="info" size={15} />
              The security deposit is usually refundable — it's part of your upfront cost, not your rent.
            </div>
          </section>

          <section className="calc-results">
            <div className="calc-stats">
              <div className="calc-stat calc-stat--primary">
                <span>Total move-in cost</span>
                <strong>{inr(animatedMoveIn)}</strong>
                <small>Everything you pay before the keys</small>
              </div>
              <div className="calc-stat">
                <span>Monthly recurring</span>
                <strong>{inr(animatedMonthly)}</strong>
                <small>Rent + maintenance</small>
              </div>
              <div className="calc-stat">
                <span>First year (excl. deposit)</span>
                <strong>{inr(animatedYear)}</strong>
                <small>12 months of rent and extras</small>
              </div>
            </div>

            <div className="calc-breakdown">
              <div className="calc-donut-wrap">
                <div
                  className="calc-donut"
                  style={{ background: `conic-gradient(${gradientStops.join(", ") || "var(--grey) 0 100%"})` }}
                  role="img"
                  aria-label="Breakdown of your move-in cost"
                >
                  <div className="calc-donut__hole">
                    <span>Deposit</span>
                    <strong>{totals.depositShare}%</strong>
                    <small>of move-in</small>
                  </div>
                </div>
              </div>
              <ul className="calc-legend">
                {breakdown.map((item) => (
                  <li key={item.key}>
                    <span className="calc-legend__dot" style={{ background: item.color }} />
                    <span className="calc-legend__label">{item.label}</span>
                    <strong>{inr(item.value)}</strong>
                    <span className="calc-legend__pct">{Math.round((item.value / Math.max(totals.moveIn, 1)) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="calc-insights">
              <div className="calc-insight">
                <Icon name="calendar" size={17} />
                <p>
                  Your first year works out to about <strong>{Math.round(totals.yearOne / Math.max(totals.monthly, 1))} months</strong> of
                  recurring rent once fees and setup are included.
                </p>
              </div>
              <div className="calc-insight">
                <Icon name="wallet" size={17} />
                <p>
                  You need <strong>{inr(totals.moveIn)}</strong> on day one. A typical Indore deposit alone is{" "}
                  <strong>{inr(costs.deposit)}</strong>.
                </p>
              </div>
            </div>
          </section>
        </div>

        <section className="calc-compare">
          <div className="calc-compare__head">
            <div>
              <p className="eyebrow">Side by side</p>
              <h2>Compare the real cost of up to three homes</h2>
              <p>Pick demo listings and we'll add up their move-in and first-year costs using each listing's own fees.</p>
            </div>
            <div className="calc-picker">
              <select value={pickId} onChange={(e) => setPickId(e.target.value)} aria-label="Choose a property to compare">
                <option value="">Choose a home…</option>
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {inr(p.rent)}/mo
                  </option>
                ))}
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={addProperty} disabled={!pickId}>
                <Icon name="plus" size={15} /> Add
              </button>
            </div>
          </div>

          {comparison.length === 0 ? (
            <div className="calc-compare__empty">
              <Icon name="compare" size={22} />
              <p>Add a home above, or open any property and use “Adjust in cost calculator”.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    <th>Home</th>
                    <th>Rent</th>
                    <th>Deposit</th>
                    <th>Move-in</th>
                    <th>Monthly</th>
                    <th>First year</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div className="compare-table__home">
                          <img src={p.image} alt="" />
                          <div>
                            <strong>{p.title}</strong>
                            <span>{p.locality}</span>
                          </div>
                        </div>
                      </td>
                      <td>{inr(p.rent)}</td>
                      <td>{inr(p.deposit)}</td>
                      <td className={classNames(p.moveIn === bestMoveIn && "is-best")}>{inr(p.moveIn)}</td>
                      <td className={classNames(p.monthly === bestMonthly && "is-best")}>{inr(p.monthly)}</td>
                      <td>{inr(p.yearOne)}</td>
                      <td>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Remove ${p.title}`}
                          onClick={() => setSelected((list) => list.filter((x) => x.id !== p.id))}
                        >
                          <Icon name="close" size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {comparison.length > 0 && (
            <p className="fine-print">
              <Icon name="info" size={13} /> Move-in = rent + deposit + brokerage + maintenance. First year excludes the
              refundable deposit. All figures come from demo listing data.
            </p>
          )}
        </section>

        <div className="calc-cta">
          <div>
            <h3>Found a home that fits?</h3>
            <p>Run your numbers through Smart Living Match and see which homes are worth a visit.</p>
          </div>
          <div className="calc-cta__actions">
            <Link to="/smart-match" className="btn btn-primary">Find my match <Icon name="sparkles" size={16} /></Link>
            <Link to="/explore" className="btn btn-outline">Browse homes</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
