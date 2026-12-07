import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Icon } from "./Icons";
import { Badge, MatchRing } from "./ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, AMENITY_LABELS, TYPE_ICONS } from "../lib/constants";
import { classNames, inr } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";
import { useToast } from "../context/ToastContext";

export default function PropertyCard({ property, variant = "grid", showMatch = false, onSavedChange }) {
  const { user } = useAuth();
  const { isCompared, toggle } = useCompare();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(Boolean(property.isSaved));
  const [saving, setSaving] = useState(false);
  const match = property.match;
  const compared = isCompared(property.id);
  const amenities = property.amenities || [];

  async function handleSave(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      notify("Sign in to save homes to your shortlist.", "info");
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const data = await api(`/me/favorites/${property.id}`, { method: "POST" });
      setSaved(data.saved);
      notify(data.message, data.saved ? "success" : "info");
      onSavedChange?.(property.id, data.saved);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSaving(false);
    }
  }

  function handleCompare(e) {
    e.preventDefault();
    e.stopPropagation();
    const result = toggle(property.id);
    if (result === "full") notify("Compare up to 3 homes at a time. Remove one to add another.", "info");
    else if (result === "added") notify("Added to comparison.", "success");
    else notify("Removed from comparison.", "info");
  }

  const href = `/property/${property.id}`;

  return (
    <article className={classNames("pcard", `pcard--${variant}`)}>
      <Link to={href} className="pcard__media" aria-label={property.title}>
        <img src={property.image || "/img/living-2bhk.jpg"} alt={property.title} loading="lazy" />
        <div className="pcard__badges">
          <span className={classNames("chip", property.verificationStatus === "verified" ? "chip--match" : "chip--demo")}>
            {property.verificationStatus === "verified" ? "Verified" : "Verification pending"}
          </span>
          {match && match.score >= 88 && <span className="chip chip--match">Top match</span>}
          {property.isAvailable === false && <span className="chip chip--dark">Rented</span>}
        </div>
        <button
          type="button"
          className={classNames("pcard__save", saved && "is-saved")}
          onClick={handleSave}
          aria-label={saved ? "Remove from saved homes" : "Save this home"}
          aria-pressed={saved}
        >
          <Icon name="heart" size={18} />
        </button>
        {match && showMatch && (
          <div className="pcard__ring">
            <MatchRing score={match.score} size={62} stroke={5} label="match" />
          </div>
        )}
      </Link>

      <div className="pcard__body">
        <div className="pcard__price-row">
          <div className="pcard__price">
            {inr(property.rent)}
            <span>/month</span>
          </div>
          {property.ownerVerified && (
            <span className="pcard__verified" title="Owner identity verified by RentIndore (demo state)">
              <Icon name="shield-check" size={14} /> Verified
            </span>
          )}
        </div>

        <h3 className="pcard__title">
          <Link to={href}>{property.title}</Link>
        </h3>

        <p className="pcard__locality">
          <Icon name="pin" size={14} />
          {property.locality}
          {match?.commute && <span className="pcard__commute">· {match.commute.label}</span>}
        </p>

        <div className="pcard__meta">
          <span>
            <Icon name={TYPE_ICONS[property.propertyType] || "home"} size={14} />
            {property.bhkLabel}
          </span>
          {property.furnishing && (
            <span>
              <Icon name="sofa" size={14} />
              {property.furnishing}
            </span>
          )}
          {property.gender && (
            <span>
              <Icon name="user" size={14} />
              {property.gender}
            </span>
          )}
          {property.areaSqft && (
            <span>
              <Icon name="grid" size={14} />
              {property.areaSqft} sq ft
            </span>
          )}
        </div>

        {amenities.length > 0 && (
          <div className="pcard__amenities">
            {amenities.slice(0, 3).map((key) => (
              <span key={key} className="amenity-pill">
                <Icon name={AMENITY_ICONS[key] || "check"} size={13} />
                {AMENITY_LABELS[key] || key}
              </span>
            ))}
            {amenities.length > 3 && <span className="amenity-pill amenity-pill--more">+{amenities.length - 3}</span>}
          </div>
        )}

        {match && showMatch && match.reasons?.length > 0 && (
          <p className="pcard__reason">
            <Icon name="sparkles" size={14} /> {match.reasons.slice(0, 2).join(" · ")}
          </p>
        )}

        <div className="pcard__footer">
          <Link to={href} className="btn btn-soft btn-sm">
            View details
            <Icon name="arrow-right" size={15} />
          </Link>
          <button
            type="button"
            className={classNames("icon-btn icon-btn--outline", compared && "is-active")}
            onClick={handleCompare}
            aria-pressed={compared}
            aria-label={compared ? "Remove from compare" : "Add to compare"}
            title={compared ? "Remove from compare" : "Add to compare"}
          >
            <Icon name="compare" size={17} />
          </button>
          {variant === "match" && (
            <Link to={href} className="btn btn-primary btn-sm pcard__cta">
              Request visit
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function PropertyCardSkeletonGrid({ count = 4 }) {
  return (
    <div className="property-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card" aria-hidden="true">
          <div className="skeleton skeleton--img" />
          <div className="skeleton-card__body">
            <div className="skeleton skeleton--line w40" />
            <div className="skeleton skeleton--line w80" />
            <div className="skeleton skeleton--line w60" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MatchBadge({ score }) {
  return <Badge tone={score >= 80 ? "teal" : "grey"} icon="sparkles">{score}% match</Badge>;
}
