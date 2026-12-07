import { useEffect, useId } from "react";
import { createPortal } from "react-dom";

import { Icon } from "./Icons";
import { initials } from "../lib/format";

export function Modal({ open, onClose, title, subtitle, children, footer, size = "md" }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal modal--${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal__head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="modal__body">{children}</div>
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="spinner" role="status">
      <span className="spinner__ring" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function LoadingBlock({ label = "Finding homes…" }) {
  return (
    <div className="loading-block">
      <Spinner />
      <p>{label}</p>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton--img" />
      <div className="skeleton-card__body">
        <div className="skeleton skeleton--line w40" />
        <div className="skeleton skeleton--line w80" />
        <div className="skeleton skeleton--line w60" />
      </div>
    </div>
  );
}

export function EmptyState({ icon = "search", title, text, action, tone = "soft" }) {
  return (
    <div className={`empty empty--${tone}`}>
      <span className="empty__icon">
        <Icon name={icon} size={26} />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, text, action, align = "left", light = false }) {
  return (
    <div className={`section-heading section-heading--${align} ${light ? "section-heading--light" : ""}`}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {text && <p className="section-heading__text">{text}</p>}
      </div>
      {action && <div className="section-heading__action">{action}</div>}
    </div>
  );
}

export function Badge({ children, tone = "grey", dot = false, icon }) {
  return (
    <span className={`badge badge--${tone}`}>
      {dot && <span className="badge__dot" />}
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

export function MatchRing({ score = 0, size = 68, stroke = 6, label, light = false }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;
  const tone = clamped >= 85 ? "high" : clamped >= 70 ? "mid" : "low";
  return (
    <div
      className={`match-ring match-ring--${tone} ${light ? "match-ring--light" : ""}`}
      style={{ width: size, height: size, "--ring-size": `${size}px` }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} className="match-ring__track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="match-ring__value"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="match-ring__label">
        <strong>{Math.round(clamped)}%</strong>
        {label && <small>{label}</small>}
      </span>
    </div>
  );
}

export function ScoreBar({ label, value, max }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="score-bar">
      <div className="score-bar__top">
        <span>{label}</span>
        <span>
          {value}/{max}
        </span>
      </div>
      <div className="score-bar__track">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Avatar({ name, tone = "teal", size = 42 }) {
  return (
    <span className={`avatar avatar--${tone}`} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials(name)}
    </span>
  );
}

export function StatCard({ label, value, icon, tone = "teal", hint }) {
  return (
    <div className="stat-card">
      <span className={`stat-card__icon stat-card__icon--${tone}`}>
        <Icon name={icon} size={19} />
      </span>
      <div>
        <p className="stat-card__label">{label}</p>
        <strong className="stat-card__value">{value}</strong>
        {hint && <p className="stat-card__hint">{hint}</p>}
      </div>
    </div>
  );
}

export function Tabs({ items, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={value === item.key}
          className={`tab ${value === item.key ? "is-active" : ""}`}
          onClick={() => onChange(item.key)}
        >
          {item.icon && <Icon name={item.icon} size={16} />}
          {item.label}
          {item.count !== undefined && <span className="tab__count">{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor, className }) {
  return (
    <label className={`field ${error ? "field--error" : ""} ${className || ""}`} htmlFor={htmlFor}>
      <span className="field__label">
        {label}
        {hint && <span className="field__hint">{hint}</span>}
      </span>
      {children}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  const id = useId();
  return (
    <label className="toggle" htmlFor={id}>
      <span className="toggle__text">
        <strong>{label}</strong>
        {description && <small>{description}</small>}
      </span>
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__thumb" />
      </span>
    </label>
  );
}
