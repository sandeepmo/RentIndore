import { useEffect, useMemo, useState } from "react";

import { Field, Modal } from "./ui";
import { Icon } from "./Icons";
import { api } from "../lib/api";
import { AMENITY_ICONS, PROPERTY_IMAGE_CHOICES, TYPE_ICONS } from "../lib/constants";
import { classNames } from "../lib/format";
import { useToast } from "../context/ToastContext";

const EMPTY = {
  title: "",
  locality: "Bhawarkua",
  propertyType: "2 BHK",
  bhk: "2",
  rent: "",
  deposit: "",
  brokerage: "",
  maintenance: "",
  furnishing: "Semi-Furnished",
  areaSqft: "",
  floor: "",
  availableFrom: "Immediately",
  description: "",
  amenities: ["wifi", "parking", "water"],
  images: ["/img/living-2bhk.jpg", "/img/bedroom.jpg", "/img/kitchen.jpg"],
  rules: "1 month notice, No smoking indoors, Guests allowed till 9 PM",
  isAvailable: true,
};

export default function PropertyForm({ open, onClose, property, onSaved }) {
  const { notify } = useToast();
  const [meta, setMeta] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      api("/meta").then(setMeta).catch(() => {});
      if (property) {
        setForm({
          title: property.title || "",
          locality: property.locality || "Bhawarkua",
          propertyType: property.propertyType || "2 BHK",
          bhk: property.bhk || "",
          rent: property.rent ?? "",
          deposit: property.deposit ?? "",
          brokerage: property.brokerage ?? "",
          maintenance: property.maintenance ?? "",
          furnishing: property.furnishing || "Semi-Furnished",
          areaSqft: property.areaSqft ?? "",
          floor: property.floor || "",
          availableFrom: property.availableFrom || "Immediately",
          description: property.description || "",
          amenities: property.amenities || [],
          images: property.images || ["/img/living-2bhk.jpg"],
          rules: (property.rules || []).join(", "),
          isAvailable: property.isAvailable !== false,
        });
      } else {
        setForm(EMPTY);
      }
      setErrors({});
      setError("");
    }
  }, [open, property]);

  const bhkOptions = useMemo(() => {
    if (!form.propertyType) return [];
    if (["PG", "Hostel", "Single Room", "Shared Flat"].includes(form.propertyType)) return [];
    return ["1", "2", "3", "4"];
  }, [form.propertyType]);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function toggleArray(key, value) {
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((x) => x !== value) : [...f[key], value],
    }));
  }

  function validate() {
    const next = {};
    if (form.title.trim().length < 8) next.title = "Give the listing a descriptive title (8+ characters).";
    if (!form.locality) next.locality = "Choose a locality.";
    if (!form.propertyType) next.propertyType = "Choose a property type.";
    if (!form.rent || Number(form.rent) < 1000) next.rent = "Enter the monthly rent in ₹.";
    if (form.description.trim().length < 40) next.description = "Add at least 40 characters describing the home.";
    if (form.images.length === 0) next.images = "Pick at least one photograph.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        locality: form.locality,
        propertyType: form.propertyType,
        bhk: bhkOptions.length ? form.bhk : "",
        rent: Number(form.rent),
        deposit: Number(form.deposit) || 0,
        brokerage: Number(form.brokerage) || 0,
        maintenance: Number(form.maintenance) || 0,
        furnishing: form.furnishing,
        areaSqft: Number(form.areaSqft) || 0,
        floor: form.floor,
        availableFrom: form.availableFrom,
        description: form.description,
        amenities: form.amenities,
        images: form.images,
        rules: form.rules.split(",").map((r) => r.trim()).filter(Boolean),
        isAvailable: form.isAvailable,
      };
      const data = await api(`/owner/properties${property ? `/${property.id}` : ""}`, {
        method: property ? "PATCH" : "POST",
        body: payload,
      });
      notify(data.message, "success");
      onSaved?.();
      onClose();
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={property ? "Edit listing" : "Add a property"}
      subtitle={property ? "Changes to key details are re-checked by an admin." : "New listings go live after a quick admin review."}
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="property-form" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : property ? "Save changes" : "Submit listing"}
            {!saving && <Icon name="check" size={16} />}
          </button>
        </>
      }
    >
      <form id="property-form" className="property-form" onSubmit={handleSubmit}>
        {error && <div className="form-error"><Icon name="alert" size={15} /> {error}</div>}

        <div className="form-section">
          <h4>The basics</h4>
          <Field label="Listing title" error={errors.title} htmlFor="pf-title">
            <input
              id="pf-title"
              type="text"
              placeholder="Sunlit 2 BHK with a balcony near Vijay Nagar"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              maxLength={180}
            />
          </Field>
          <div className="grid-2">
            <Field label="Locality" error={errors.locality} htmlFor="pf-locality">
              <select id="pf-locality" value={form.locality} onChange={(e) => update("locality", e.target.value)}>
                {(meta?.localities || []).map((l) => <option key={l.name}>{l.name}</option>)}
              </select>
            </Field>
            <Field label="Property type" error={errors.propertyType} htmlFor="pf-type">
              <select
                id="pf-type"
                value={form.propertyType}
                onChange={(e) => {
                  update("propertyType", e.target.value);
                  update("bhk", ["PG", "Hostel", "Single Room", "Shared Flat"].includes(e.target.value) ? "" : "2");
                }}
              >
                {(meta?.propertyTypes || []).map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
              </select>
            </Field>
          </div>
          {bhkOptions.length > 0 && (
            <Field label="Bedrooms" htmlFor="pf-bhk">
              <select id="pf-bhk" value={form.bhk} onChange={(e) => update("bhk", e.target.value)}>
                {bhkOptions.map((b) => <option key={b} value={b}>{b} BHK</option>)}
              </select>
            </Field>
          )}
          <Field label="Description" hint={`${form.description.length}/800`} error={errors.description} htmlFor="pf-desc">
            <textarea
              id="pf-desc"
              rows={4}
              maxLength={800}
              placeholder="Describe the light, the rooms, the neighbourhood and what makes this home easy to live in."
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
            />
          </Field>
        </div>

        <div className="form-section">
          <h4>Pricing</h4>
          <div className="grid-2">
            <Field label="Monthly rent (₹)" error={errors.rent} htmlFor="pf-rent">
              <input id="pf-rent" type="number" min="1000" step="500" placeholder="18000" value={form.rent} onChange={(e) => update("rent", e.target.value)} />
            </Field>
            <Field label="Security deposit (₹)" htmlFor="pf-deposit">
              <input id="pf-deposit" type="number" min="0" step="500" placeholder="36000" value={form.deposit} onChange={(e) => update("deposit", e.target.value)} />
            </Field>
            <Field label="Brokerage (₹)" hint="Optional" htmlFor="pf-brokerage">
              <input id="pf-brokerage" type="number" min="0" step="500" placeholder="0" value={form.brokerage} onChange={(e) => update("brokerage", e.target.value)} />
            </Field>
            <Field label="Maintenance / month (₹)" hint="Optional" htmlFor="pf-maintenance">
              <input id="pf-maintenance" type="number" min="0" step="100" placeholder="1000" value={form.maintenance} onChange={(e) => update("maintenance", e.target.value)} />
            </Field>
            <Field label="Area (sq ft)" htmlFor="pf-area">
              <input id="pf-area" type="number" min="50" step="10" placeholder="950" value={form.areaSqft} onChange={(e) => update("areaSqft", e.target.value)} />
            </Field>
            <Field label="Furnishing" htmlFor="pf-furnishing">
              <select id="pf-furnishing" value={form.furnishing} onChange={(e) => update("furnishing", e.target.value)}>
                {(meta?.furnishingOptions || ["Furnished", "Semi-Furnished", "Unfurnished"]).map((f) => <option key={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Floor" hint="Optional" htmlFor="pf-floor">
              <input id="pf-floor" type="text" placeholder="2nd of 4" value={form.floor} onChange={(e) => update("floor", e.target.value)} />
            </Field>
            <Field label="Available from" htmlFor="pf-available">
              <input id="pf-available" type="text" placeholder="Immediately or 1 Dec 2026" value={form.availableFrom} onChange={(e) => update("availableFrom", e.target.value)} />
            </Field>
          </div>
        </div>

        <div className="form-section">
          <h4>Amenities</h4>
          <div className="amenity-picker amenity-picker--compact">
            {(meta?.amenities || []).map((a) => (
              <button
                key={a.key}
                type="button"
                className={classNames("amenity-option", form.amenities.includes(a.key) && "is-active")}
                onClick={() => toggleArray("amenities", a.key)}
              >
                <span className="amenity-option__icon"><Icon name={AMENITY_ICONS[a.key] || "check"} size={17} /></span>
                <span>{a.label}</span>
                <span className="amenity-option__check">{form.amenities.includes(a.key) && <Icon name="check" size={13} />}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-section">
          <h4>Photographs</h4>
          <p className="form-hint">
            <Icon name="info" size={14} /> Photo uploads are simulated in this demo — choose from the demo photo library.
          </p>
          <div className="photo-picker">
            {PROPERTY_IMAGE_CHOICES.map((img) => {
              const index = form.images.indexOf(img.src);
              return (
                <button
                  key={img.src}
                  type="button"
                  className={classNames("photo-option", index >= 0 && "is-active")}
                  onClick={() => toggleArray("images", img.src)}
                  aria-pressed={index >= 0}
                >
                  <img src={img.src} alt={img.label} />
                  <span>{img.label}</span>
                  {index >= 0 && <span className="photo-option__order">{index + 1}</span>}
                </button>
              );
            })}
          </div>
          {errors.images && <span className="field__error">{errors.images}</span>}
        </div>

        <div className="form-section">
          <h4>House rules</h4>
          <Field label="Rules" hint="Separate with commas" htmlFor="pf-rules">
            <input
              id="pf-rules"
              type="text"
              value={form.rules}
              onChange={(e) => update("rules", e.target.value)}
              placeholder="1 month notice, No smoking, No pets"
            />
          </Field>
          <label className="checkbox-row">
            <input type="checkbox" checked={form.isAvailable} onChange={(e) => update("isAvailable", e.target.checked)} />
            <span>This home is currently available for visits and new tenants.</span>
          </label>
        </div>

        <div className="inline-note">
          <Icon name="info" size={15} />
          This is a demo listing. No real tenant or payment is involved, and verification badges are demo states.
        </div>
      </form>
    </Modal>
  );
}
