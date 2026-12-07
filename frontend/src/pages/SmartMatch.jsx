import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Icon } from "../components/Icons";
import { Badge } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, LOCATIONS } from "../lib/constants";
import { classNames, inr } from "../lib/format";
import { useToast } from "../context/ToastContext";

const STEPS = [
  { key: "location", label: "Where", title: "Where do you need a home?", sub: "Pick up to three localities and tell us where you study or work." },
  { key: "budget", label: "Budget", title: "What can you comfortably spend?", sub: "We'll weigh rent and deposit together — not rent alone." },
  { key: "type", label: "Home", title: "What kind of property?", sub: "Choose every format you'd genuinely consider." },
  { key: "amenities", label: "Must-haves", title: "What matters to you?", sub: "Select the things you don't want to compromise on." },
  { key: "lifestyle", label: "Lifestyle", title: "How do you live?", sub: "This helps us read between the lines of a listing." },
];

const LIFESTYLES = [
  { key: "Student", icon: "pg", text: "College-first, budget-aware" },
  { key: "Working professional", icon: "building", text: "Commute and connectivity" },
  { key: "Family", icon: "users", text: "Space, safety and schools" },
  { key: "Single occupant", icon: "user", text: "Simple, independent living" },
];

const AMENITY_KEYS = ["wifi", "food", "parking", "furnished", "ac", "security", "power-backup", "gym", "public-transport"];

const DEFAULT_PREFS = {
  localities: [],
  landmark: "SGSITS",
  maxCommute: 25,
  budgetMin: 5000,
  budgetMax: 15000,
  depositMax: 30000,
  types: [],
  amenities: [],
  furnishing: "Any",
  lifestyle: "",
  shared: "Open to it",
};

export default function SmartMatch() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api("/meta").then(setMeta).catch(() => {});
    try {
      const stored = JSON.parse(localStorage.getItem("rentindore_match") || "null");
      if (stored) setPrefs({ ...DEFAULT_PREFS, ...stored });
    } catch {
      /* ignore */
    }
  }, []);

  const current = STEPS[step];
  const progress = ((step + 1) / STEPS.length) * 100;

  const summary = useMemo(
    () => [
      { label: "Areas", value: prefs.localities.length ? prefs.localities.join(", ") : "Not set yet" },
      { label: "Budget", value: `${inr(prefs.budgetMin)} – ${inr(prefs.budgetMax)}/mo` },
      { label: "Deposit up to", value: inr(prefs.depositMax) },
      { label: "Home type", value: prefs.types.length ? prefs.types.join(", ") : "Not set yet" },
      { label: "Must-haves", value: prefs.amenities.length ? `${prefs.amenities.length} selected` : "No strong preference" },
      { label: "Lifestyle", value: prefs.lifestyle || "Not set yet" },
    ],
    [prefs]
  );

  function set(key, value) {
    setPrefs((p) => ({ ...p, [key]: value }));
    setError("");
  }

  function toggleArray(key, value, max) {
    setPrefs((p) => {
      if (p[key].includes(value)) return { ...p, [key]: p[key].filter((v) => v !== value) };
      if (max && p[key].length >= max) {
        notify(`Pick up to ${max} ${key === "localities" ? "localities" : "options"}.`, "info");
        return p;
      }
      return { ...p, [key]: [...p[key], value] };
    });
    setError("");
  }

  function validate() {
    if (step === 0 && prefs.localities.length === 0) {
      setError("Pick at least one locality so we know where to look.");
      return false;
    }
    if (step === 1) {
      if (!prefs.budgetMax || prefs.budgetMax < 2000) {
        setError("Set a monthly budget above ₹2,000.");
        return false;
      }
      if (prefs.budgetMin > prefs.budgetMax) {
        setError("Your minimum budget is higher than your maximum.");
        return false;
      }
    }
    if (step === 2 && prefs.types.length === 0) {
      setError("Choose at least one property type you'd consider.");
      return false;
    }
    if (step === 4 && !prefs.lifestyle) {
      setError("Pick the lifestyle that sounds most like you.");
      return false;
    }
    return true;
  }

  async function next() {
    if (!validate()) return;
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      return;
    }
    setSubmitting(true);
    try {
      const data = await api("/match", { method: "POST", body: prefs });
      localStorage.setItem("rentindore_match", JSON.stringify(prefs));
      sessionStorage.setItem("rentindore_match_results", JSON.stringify(data));
      navigate("/smart-match/results");
    } catch (err) {
      notify(err.message, "error");
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page smart-match-page">
      <div className="container">
        <header className="match-header">
          <div>
            <Badge tone="teal" icon="sparkles">Smart Living Match</Badge>
            <h1>Tell us how you live. We'll find the homes that fit.</h1>
            <p>
              Five quick questions. A transparent score on budget, commute, amenities, property type, furnishing and
              availability. No sign-up needed to see your matches.
            </p>
          </div>
          <div className="match-header__stat">
            <span className="match-header__stat-num">6</span>
            <span>weighted factors</span>
            <small>Every score explained</small>
          </div>
        </header>

        <div className="wizard">
          <aside className="wizard__side">
            <div className="wizard__progress">
              <div className="wizard__progress-bar"><span style={{ width: `${progress}%` }} /></div>
              <span>Step {step + 1} of {STEPS.length}</span>
            </div>
            <ol className="wizard__steps">
              {STEPS.map((s, i) => (
                <li key={s.key} className={classNames(i === step && "is-active", i < step && "is-done")}>
                  <button
                    type="button"
                    onClick={() => i < step && setStep(i)}
                    disabled={i > step}
                    aria-current={i === step ? "step" : undefined}
                  >
                    <span className="wizard__step-num">{i < step ? <Icon name="check" size={13} /> : i + 1}</span>
                    <span>
                      <strong>{s.label}</strong>
                      <small>{s.title}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ol>

            <div className="wizard__summary">
              <h4>Your brief</h4>
              {summary.map((row) => (
                <div key={row.label}>
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              ))}
            </div>
          </aside>

          <div className="wizard__panel">
            <div className="wizard__head">
              <span className="eyebrow">Step {step + 1} · {current.label}</span>
              <h2>{current.title}</h2>
              <p>{current.sub}</p>
            </div>

            <div className="wizard__body">
              {step === 0 && (
                <div className="stack-6">
                  <div>
                    <label className="input-label">Preferred localities <span>up to 3</span></label>
                    <div className="select-grid">
                      {(meta?.localities || LOCATIONS.map((name) => ({ name }))).map((loc) => (
                        <button
                          key={loc.name}
                          type="button"
                          className={classNames("select-tile", prefs.localities.includes(loc.name) && "is-active")}
                          onClick={() => toggleArray("localities", loc.name, 3)}
                        >
                          <Icon name="pin" size={16} />
                          <span>{loc.name}</span>
                          {prefs.localities.includes(loc.name) && <Icon name="check" size={15} className="select-tile__check" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid-2">
                    <label className="field">
                      <span className="field__label">College or workplace</span>
                      <select value={prefs.landmark} onChange={(e) => set("landmark", e.target.value)}>
                        {meta?.landmarks.map((lm) => (
                          <option key={lm.name} value={lm.name}>{lm.name} — {lm.area}</option>
                        ))}
                      </select>
                      <span className="field__hint">Used for a demo commute estimate.</span>
                    </label>

                    <div className="field">
                      <span className="field__label">Maximum commute <strong className="range-value">{prefs.maxCommute} min</strong></span>
                      <input
                        type="range"
                        min="5"
                        max="60"
                        step="5"
                        value={prefs.maxCommute}
                        onChange={(e) => set("maxCommute", Number(e.target.value))}
                        className="range"
                        aria-label="Maximum commute time in minutes"
                      />
                      <div className="range-scale"><span>5 min</span><span>30 min</span><span>60 min</span></div>
                    </div>
                  </div>

                  <div className="inline-note">
                    <Icon name="info" size={15} />
                    Commute times are demo estimates based on straight-line distance — not live traffic or routing data.
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="stack-6">
                  <div className="budget-fields">
                    <label className="field">
                      <span className="field__label">Minimum rent</span>
                      <div className="money-input">
                        <span>₹</span>
                        <input
                          type="number"
                          min="0"
                          step="500"
                          value={prefs.budgetMin}
                          onChange={(e) => set("budgetMin", Number(e.target.value))}
                        />
                      </div>
                    </label>
                    <label className="field">
                      <span className="field__label">Maximum rent</span>
                      <div className="money-input">
                        <span>₹</span>
                        <input
                          type="number"
                          min="2000"
                          step="500"
                          value={prefs.budgetMax}
                          onChange={(e) => set("budgetMax", Number(e.target.value))}
                        />
                      </div>
                    </label>
                  </div>

                  <div className="field">
                    <span className="field__label">Monthly rent ceiling <strong className="range-value">{inr(prefs.budgetMax)}</strong></span>
                    <input
                      type="range"
                      min="3000"
                      max="50000"
                      step="500"
                      value={prefs.budgetMax}
                      onChange={(e) => set("budgetMax", Number(e.target.value))}
                      className="range"
                      aria-label="Maximum monthly rent"
                    />
                    <div className="range-scale"><span>₹3,000</span><span>₹25,000</span><span>₹50,000</span></div>
                  </div>

                  <div className="field">
                    <span className="field__label">Maximum security deposit <strong className="range-value">{inr(prefs.depositMax)}</strong></span>
                    <input
                      type="range"
                      min="0"
                      max="100000"
                      step="5000"
                      value={prefs.depositMax}
                      onChange={(e) => set("depositMax", Number(e.target.value))}
                      className="range"
                      aria-label="Maximum security deposit"
                    />
                    <div className="range-scale"><span>₹0</span><span>₹50,000</span><span>₹1,00,000</span></div>
                  </div>

                  <div className="budget-summary">
                    <div><span>Monthly budget</span><strong>{inr(prefs.budgetMin)} – {inr(prefs.budgetMax)}</strong></div>
                    <div><span>Upfront deposit</span><strong>up to {inr(prefs.depositMax)}</strong></div>
                    <div><span>First-year rent ceiling</span><strong>{inr(prefs.budgetMax * 12, { compact: true })}</strong></div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="stack-6">
                  <div className="type-grid">
                    {meta?.propertyTypes.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        className={classNames("type-card", prefs.types.includes(t.key) && "is-active")}
                        onClick={() => toggleArray("types", t.key)}
                      >
                        <span className="type-card__icon"><Icon name={t.icon} size={22} /></span>
                        <strong>{t.label}</strong>
                        <small>{t.sub}</small>
                        {prefs.types.includes(t.key) && <span className="type-card__check"><Icon name="check" size={13} /></span>}
                      </button>
                    ))}
                  </div>
                  <div className="inline-note">
                    <Icon name="info" size={15} />
                    Pick more than one if you're flexible — we'll rank close alternatives lower than exact matches.
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="stack-6">
                  <div className="amenity-picker">
                    {AMENITY_KEYS.map((key) => {
                      const amenity = meta?.amenities.find((a) => a.key === key);
                      const active = prefs.amenities.includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          className={classNames("amenity-option", active && "is-active")}
                          onClick={() => toggleArray("amenities", key)}
                          aria-pressed={active}
                        >
                          <span className="amenity-option__icon"><Icon name={AMENITY_ICONS[key]} size={19} /></span>
                          <span>{amenity?.label || key}</span>
                          <span className="amenity-option__check">{active && <Icon name="check" size={14} />}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="inline-note">
                    <Icon name="info" size={15} />
                    Amenities are worth 20% of your match score. Only select what you'd truly walk away over.
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="stack-6">
                  <div>
                    <label className="input-label">Which describes you best?</label>
                    <div className="lifestyle-grid">
                      {LIFESTYLES.map((l) => (
                        <button
                          key={l.key}
                          type="button"
                          className={classNames("lifestyle-card", prefs.lifestyle === l.key && "is-active")}
                          onClick={() => set("lifestyle", l.key)}
                        >
                          <span className="lifestyle-card__icon"><Icon name={l.icon} size={20} /></span>
                          <strong>{l.key}</strong>
                          <small>{l.text}</small>
                          {prefs.lifestyle === l.key && <span className="lifestyle-card__check"><Icon name="check" size={13} /></span>}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid-2">
                    <div className="field">
                      <span className="field__label">Shared accommodation</span>
                      <div className="segmented">
                        {["Prefer private", "Open to it", "Prefer shared"].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={classNames(prefs.shared === opt && "is-active")}
                            onClick={() => set("shared", opt)}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="field">
                      <span className="field__label">Furnishing preference</span>
                      <div className="segmented">
                        {["Any", "Furnished", "Unfurnished"].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={classNames(prefs.furnishing === opt && "is-active")}
                            onClick={() => set("furnishing", opt)}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="match-weight-note">
                    <Icon name="sparkles" size={17} />
                    <div>
                      <strong>How we'll score your matches</strong>
                      <p>Budget 25% · Location & commute 25% · Amenities 20% · Property type 15% · Furnishing 10% · Availability 5%</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p className="form-error">
                <Icon name="alert" size={15} /> {error}
              </p>
            )}

            <div className="wizard__footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => (step === 0 ? navigate(-1) : setStep((s) => s - 1))}
              >
                <Icon name="arrow-left" size={16} /> {step === 0 ? "Back" : "Previous"}
              </button>
              <div className="wizard__footer-right">
                {step === 3 && (
                  <button type="button" className="link-btn" onClick={() => { setStep(4); setError(""); }}>
                    Skip this step
                  </button>
                )}
                <button type="button" className="btn btn-primary" onClick={next} disabled={submitting}>
                  {submitting ? "Finding your matches…" : step === STEPS.length - 1 ? "See my matches" : "Continue"}
                  {!submitting && <Icon name={step === STEPS.length - 1 ? "sparkles" : "arrow-right"} size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        <p className="wizard__disclaimer">
          <Icon name="info" size={15} />
          Smart Living Match scores demo listings against your preferences. It never fabricates availability, travel
          times or verification. <Link to="/how-it-works">Read how scoring works.</Link>
        </p>
      </div>
    </div>
  );
}
