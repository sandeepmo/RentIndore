import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import PropertyCard from "../components/PropertyCard";
import PropertyMap from "../components/PropertyMap";
import RequestVisitModal from "../components/RequestVisitModal";
import { Badge, EmptyState, Field, LoadingBlock, Modal, MatchRing } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_ICONS, AMENITY_LABELS } from "../lib/constants";
import { classNames, dateLabel, inr } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";
import { useToast } from "../context/ToastContext";

const REPORT_REASONS = ["Incorrect rent", "Already rented", "Fake listing", "Wrong photographs", "Misleading amenities", "Other"];

export default function PropertyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isCompared, toggle } = useCompare();
  const { notify } = useToast();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [lightbox, setLightbox] = useState(-1);
  const [visitOpen, setVisitOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [reporting, setReporting] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryText, setInquiryText] = useState("");
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/properties/${id}`)
      .then((data) => {
        if (!active) return;
        setProperty(data.property);
        setSaved(Boolean(data.property.isSaved));
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const costs = useMemo(() => {
    if (!property) return null;
    const parts = [property.rent, property.deposit, property.brokerage, property.maintenance];
    if (parts.some((value) => value == null)) return null;
    return {
      moveIn: parts.reduce((sum, value) => sum + value, 0),
      monthly: property.rent + property.maintenance,
      deposit: property.deposit,
    };
  }, [property]);

  async function handleSave() {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    try {
      const data = await api(`/me/favorites/${property.id}`, { method: "POST" });
      setSaved(data.saved);
      notify(data.message, data.saved ? "success" : "info");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  function handleCompare() {
    const result = toggle(property.id);
    if (result === "full") notify("Compare up to 3 homes. Remove one from the compare bar first.", "info");
    else if (result === "added") notify("Added to comparison.", "success");
    else notify("Removed from comparison.", "info");
  }

  async function submitInquiry(e) {
    e.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setAsking(true);
    try {
      const data = await api("/me/inquiries", {
        method: "POST",
        body: { propertyId: property.id, message: inquiryText },
      });
      notify(data.message, "success");
      setInquiryOpen(false);
      setInquiryText("");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setAsking(false);
    }
  }

  async function submitReport(e) {
    e.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setReporting(true);
    try {
      const data = await api(`/properties/${property.id}/report`, {
        method: "POST",
        body: { reason: reportReason, details: reportDetails },
      });
      notify(data.message, "success");
      setReportOpen(false);
      setReportDetails("");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setReporting(false);
    }
  }

  if (loading) return <LoadingBlock label="Opening this home…" />;
  if (error || !property) {
    return (
      <div className="container page">
        <EmptyState
          icon="alert"
          title="This home isn't available"
          text={error || "The listing may have been removed."}
          action={<Link to="/explore" className="btn btn-primary">Back to all homes</Link>}
        />
      </div>
    );
  }

  const images = property.images || [];
  const hasPhotos = images.length > 0;
  const compared = isCompared(property.id);
  const isVerified = property.verificationStatus === "verified";
  const trustTone = isVerified ? "green" : property.verificationStatus === "rejected" ? "red" : "amber";
  const trustLabel = isVerified ? "Verified by RentIndore" : "Verification pending";

  return (
    <div className="page property-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <Icon name="arrow-right" size={12} />
          <Link to="/explore">Properties</Link>
          <Icon name="arrow-right" size={12} />
          <Link to={`/explore?locality=${encodeURIComponent(property.locality)}`}>{property.locality}</Link>
          <Icon name="arrow-right" size={12} />
          <span>{property.bhkLabel}</span>
        </nav>

        <div className="gallery">
          {hasPhotos ? (
            <button type="button" className="gallery__main" onClick={() => setLightbox(0)} aria-label="Open photo gallery">
              <img src={images[0]} alt={property.title} />
              <span className="gallery__count">
                <Icon name="grid" size={14} /> {images.length} photo{images.length === 1 ? "" : "s"}
              </span>
            </button>
          ) : (
            <div className="gallery__main gallery__main--empty">
              <img src="/img/photo-unavailable.svg" alt="Photos not yet available" />
              <span className="gallery__count"><Icon name="info" size={14} /> No photos supplied</span>
            </div>
          )}
          <div className="gallery__side">
            {hasPhotos &&
              images.slice(1, 3).map((src, i) => (
                <button key={src + i} type="button" onClick={() => setLightbox(i + 1)} aria-label={`View photo ${i + 2}`}>
                  <img src={src} alt={`${property.title} photo ${i + 2}`} />
                </button>
              ))}
            {hasPhotos && images.length < 3 && (
              <div className="gallery__placeholder">
                <Icon name="home" size={28} />
                <span>More photos coming soon</span>
              </div>
            )}
            {hasPhotos && images.length > 3 && (
              <button type="button" className="gallery__more" onClick={() => setLightbox(0)}>
                +{images.length - 3} more
              </button>
            )}
            {!hasPhotos && (
              <div className="gallery__placeholder gallery__placeholder--note">
                <Icon name="info" size={26} />
                <span>Photos for this home haven’t been added yet, and RentIndore never substitutes unrelated images.</span>
              </div>
            )}
          </div>
        </div>

        {property.photoStatus === "illustrative" && (
          <p className="gallery__disclaimer">
            <Icon name="info" size={14} />
            Representative images — photographs of this specific home haven’t been supplied yet. Ask for current
            photos at the visit.
          </p>
        )}

        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-head">
              <div className="detail-head__badges">
                {isVerified ? (
                  <Badge tone="green" icon="shield-check">Verified listing</Badge>
                ) : (
                  <Badge tone="amber" dot>Verification pending</Badge>
                )}
                {property.ownerVerified && <Badge tone="green" icon="shield-check">Owner verified</Badge>}
                {property.isAvailable === true && <Badge tone="teal" dot>Available</Badge>}
                {property.isAvailable === false && <Badge tone="red" dot>Rented</Badge>}
                {property.isAvailable == null && <Badge tone="grey" dot>Availability unknown</Badge>}
              </div>
              <h1>{property.title}</h1>
              <p className="detail-head__loc">
                <Icon name="pin" size={16} /> {property.address || `${property.locality}, Indore`}
                {property.rating > 0 && (
                  <span className="rating">
                    <Icon name="star" size={14} /> {property.rating.toFixed(1)}
                    <small>({property.reviewsCount} demo reviews)</small>
                  </span>
                )}
              </p>
            </div>

            <div className="fact-row">
              <div className="fact"><span>Type</span><strong>{property.propertyType}</strong></div>
              <div className="fact"><span>Sharing</span><strong>{property.sharingOptions?.length ? property.sharingOptions.join(" / ") : "Not listed"}</strong></div>
              <div className="fact"><span>Gender</span><strong>{property.gender || "Not listed"}</strong></div>
              <div className="fact"><span>Furnishing</span><strong>{property.furnishing || "Not listed"}</strong></div>
              <div className="fact"><span>Food</span><strong>{property.foodIncluded ? "Mess mentioned" : "Not listed"}</strong></div>
              <div className="fact">
                <span>Availability</span>
                <strong>
                  {property.isAvailable === true
                    ? property.availableFrom || "Available"
                    : property.isAvailable === false
                      ? "Rented out"
                      : "Unknown"}
                </strong>
              </div>
            </div>

            <section className="detail-section">
              <h2>About this home</h2>
              <p className="detail-description">{property.description}</p>
              <div className="detail-highlights">
                <span>
                  <Icon name="wallet" size={15} />{" "}
                  {property.deposit == null ? "Deposit not listed" : `${inr(property.deposit)} deposit`}
                </span>
                {property.furnishing && <span><Icon name="sofa" size={15} /> {property.furnishing}</span>}
                {property.gender && <span><Icon name="user" size={15} /> {property.gender}</span>}
                <span>
                  <Icon name="clock" size={15} />{" "}
                  {property.lastConfirmed ? `Confirmed ${dateLabel(property.lastConfirmed)}` : "Not confirmed yet"}
                </span>
              </div>

              
            </section>

            <section className="detail-section">
              <h2>What's included</h2>
              <div className="amenity-grid">
                {(property.amenities || []).map((key) => (
                  <div key={key} className="amenity-tile">
                    <span className="amenity-tile__icon"><Icon name={AMENITY_ICONS[key] || "check"} size={18} /></span>
                    <span>{AMENITY_LABELS[key] || key}</span>
                  </div>
                ))}
                {(property.amenities || []).length === 0 && (
                  <p className="muted">No amenities are listed for this home — ask before you visit.</p>
                )}
              </div>
            </section>

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Trust profile</h2>
                <Badge tone={trustTone} dot>{trustLabel}</Badge>
              </div>
              <div className="trust-grid">
                <div className="trust-item">
                  <span className={classNames("trust-item__icon", property.ownerVerified ? "is-verified" : "is-pending")}>
                    <Icon name={property.ownerVerified ? "shield-check" : "shield"} size={19} />
                  </span>
                  <div>
                    <strong>Owner identity</strong>
                    <span>{property.ownerVerified ? "Verified by RentIndore" : "Not published yet"}</span>
                  </div>
                </div>
                <div className="trust-item">
                  <span className={classNames("trust-item__icon", property.docsVerified ? "is-verified" : "is-pending")}>
                    <Icon name={property.docsVerified ? "doc" : "alert"} size={19} />
                  </span>
                  <div>
                    <strong>Ownership documents</strong>
                    <span>{property.docsVerified ? "Documents checked" : "Awaiting document check"}</span>
                  </div>
                </div>
                <div className="trust-item">
                  <span className="trust-item__icon is-neutral"><Icon name="clock" size={19} /></span>
                  <div>
                    <strong>Listing last confirmed</strong>
                    <span>{property.lastConfirmed ? dateLabel(property.lastConfirmed) : "Never confirmed"}</span>
                  </div>
                </div>
                <div className="trust-item">
                  <span className="trust-item__icon is-neutral"><Icon name="eye" size={19} /></span>
                  <div>
                    <strong>Renter interest</strong>
                    <span>{property.views} demo views · {property.reviewsCount} reviews</span>
                  </div>
                </div>
              </div>
              <div className="trust-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportOpen(true)}>
                  <Icon name="alert" size={15} /> Report this listing
                </button>
                <p className="fine-print">
                  Never pay a deposit before visiting the home and checking the ownership documents.
                </p>
              </div>
            </section>

            <section className="detail-section">
              <h2>Getting around</h2>
              <p className="muted">Approximate commute estimates from this locality — demo estimates, not live routing.</p>
              <div className="commute-list">
                {(property.commutes || []).map((c) => (
                  <div key={c.landmark} className="commute-row">
                    <div className="commute-row__label">
                      <Icon name="pin" size={15} />
                      <span>{c.landmark}</span>
                    </div>
                    <div className="commute-row__bar">
                      <span style={{ width: `${Math.min(100, (c.minutes / 45) * 100)}%` }} />
                    </div>
                    <span className="commute-row__value">{c.km} km · {c.label}</span>
                  </div>
                ))}
              </div>
            </section>

            {property.rules?.length > 0 && (
              <section className="detail-section">
                <div className="detail-section__head">
                  <h2>House rules</h2>
                </div>
                <ul className="rules-list">
                  {property.rules.map((rule) => (
                    <li key={rule}><Icon name="check" size={15} /> {rule}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Location</h2>
                <Badge tone={property.coordsVerified ? "green" : "grey"} dot>
                  {property.coordsVerified ? "Exact pin" : "Approximate"}
                </Badge>
              </div>
              <PropertyMap
                lat={property.lat}
                lng={property.lng}
                locality={property.locality}
                area={property.localityArea}
                exact={Boolean(property.coordsVerified)}
              />
            </section>

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Similar homes</h2>
                <Link to={`/explore?locality=${encodeURIComponent(property.locality)}`} className="link-btn">
                  More in {property.locality}
                </Link>
              </div>
              <div className="property-grid property-grid--three">
                {(property.similar || []).map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
              </div>
            </section>
          </div>

          <aside className="detail-aside">
            <div className="booking-card">
              <div className="booking-card__price">
                <strong>{inr(property.rent)}</strong>
                <span>/month</span>
              </div>
              <p className="booking-card__deposit">
                {property.deposit == null ? "Deposit not listed" : `${inr(property.deposit)} security deposit`}
                {property.furnishing ? ` · ${property.furnishing}` : ""}
              </p>

              <div className="booking-card__cta">
                <button type="button" className="btn btn-primary btn-block" onClick={() => setVisitOpen(true)}>
                  <Icon name="calendar" size={17} /> Request a visit
                </button>
                <div className="booking-card__row">
                  <button type="button" className={classNames("btn btn-outline", saved && "is-saved")} onClick={handleSave}>
                    <Icon name="heart" size={16} /> {saved ? "Saved" : "Save"}
                  </button>
                  <button
                    type="button"
                    className={classNames("btn btn-outline", compared && "is-active")}
                    onClick={handleCompare}
                  >
                    <Icon name="compare" size={16} /> Compare
                  </button>
                </div>
                <button type="button" className="btn btn-soft btn-block" onClick={() => setInquiryOpen(true)}>
                  <Icon name="mail" size={16} /> Ask a question
                </button>
              </div>

              {!costs && (
                <p className="fine-print">
                  <Icon name="info" size={13} /> Move-in cost can’t be calculated — this listing doesn’t publish
                  the deposit and fees. Ask for a written breakdown.
                </p>
              )}

              {costs && (
                <div className="cost-preview">
                  <h4>Estimated to move in</h4>
                  <div><span>First month rent</span><strong>{inr(property.rent)}</strong></div>
                  <div><span>Security deposit</span><strong>{inr(property.deposit)}</strong></div>
                  {property.brokerage > 0 && <div><span>Brokerage</span><strong>{inr(property.brokerage)}</strong></div>}
                  {property.maintenance > 0 && <div><span>Maintenance</span><strong>{inr(property.maintenance)}</strong></div>}
                  <div className="cost-preview__total"><span>Total</span><strong>{inr(costs.moveIn)}</strong></div>
                  <Link to={`/calculator?rent=${property.rent}&deposit=${property.deposit}&brokerage=${property.brokerage}&maintenance=${property.maintenance}`} className="link-btn">
                    Adjust in cost calculator <Icon name="arrow-right" size={13} />
                  </Link>
                </div>
              )}

              {property.owner && (
                <div className="owner-mini">
                  <span className="owner-mini__avatar">{property.owner.initials}</span>
                  <div>
                    <strong>{property.owner.name}</strong>
                    <span>{property.owner.listingCount || property.ownerListingCount} listings · member since {property.owner.memberSince}</span>
                  </div>
                  {property.owner.ownerVerified && <Icon name="shield-check" size={18} className="owner-mini__verified" />}
                </div>
              )}

              <p className="fine-print fine-print--center">
                <Icon name="info" size={13} /> Listing details are managed by RentIndore. Confirm final terms
                at the visit.
              </p>
            </div>

            <div className="aside-tip">
              <Icon name="shield-check" size={18} />
              <div>
                <strong>Visit before you pay</strong>
                <p>Never transfer a deposit without seeing the home and checking ownership documents.</p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <RequestVisitModal open={visitOpen} onClose={() => setVisitOpen(false)} property={property} />

      <Modal
        open={lightbox >= 0}
        onClose={() => setLightbox(-1)}
        title={`${property.title} — photos`}
        subtitle={property.photoStatus === "illustrative" ? "Representative images" : "Listing photography"}
        size="lg"
      >
        {lightbox >= 0 && (
          <div className="lightbox">
            <img src={images[lightbox]} alt={`${property.title} photo ${lightbox + 1}`} />
            <div className="lightbox__controls">
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setLightbox((i) => (i - 1 + images.length) % images.length)}>
                <Icon name="arrow-left" size={15} /> Previous
              </button>
              <span>{lightbox + 1} / {images.length}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setLightbox((i) => (i + 1) % images.length)}>
                Next <Icon name="arrow-right" size={15} />
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report this listing"
        subtitle="Our trust & safety team reviews every report."
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>Cancel</button>
            <button type="submit" form="report-form" className="btn btn-primary" disabled={reporting}>
              {reporting ? "Sending…" : "Submit report"}
            </button>
          </>
        }
      >
        <form id="report-form" onSubmit={submitReport} className="stack-4">
          <Field label="What's wrong?" htmlFor="report-reason">
            <select id="report-reason" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
              {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="More detail" hint="Optional" htmlFor="report-details">
            <textarea
              id="report-details"
              rows={3}
              maxLength={600}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Tell us what you noticed…"
            />
          </Field>
          <p className="fine-print">Reports are stored in this demo database and reviewed in the admin panel.</p>
        </form>
      </Modal>

      <Modal
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title="Ask about this home"
        subtitle={property.title}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setInquiryOpen(false)}>Cancel</button>
            <button type="submit" form="inquiry-form" className="btn btn-primary" disabled={asking}>
              {asking ? "Sending…" : "Send question"}
            </button>
          </>
        }
      >
        <form id="inquiry-form" onSubmit={submitInquiry} className="stack-4">
          <Field
            label="Your question"
            hint="At least 10 characters"
            htmlFor="inquiry-text"
          >
            <textarea
              id="inquiry-text"
              rows={4}
              minLength={10}
              maxLength={800}
              required
              value={inquiryText}
              onChange={(e) => setInquiryText(e.target.value)}
              placeholder="Is the rent negotiable for a 12-month agreement? Is the deposit refundable?"
            />
          </Field>
          <p className="fine-print">Your question is stored with this listing and answered by the RentIndore team.</p>
        </form>
      </Modal>
    </div>
  );
}
