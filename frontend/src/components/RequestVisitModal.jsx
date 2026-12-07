import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Field, Modal } from "./ui";
import { Icon } from "./Icons";
import { api } from "../lib/api";
import { TIME_SLOTS } from "../lib/constants";
import { inr, todayISO } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function RequestVisitModal({ open, onClose, property }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("11:00 AM");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setDate(todayISO());
      setTime("11:00 AM");
      setMessage("");
      setErrors({});
      setFormError("");
      setDone(false);
    }
  }, [open]);

  if (!property) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      onClose();
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setSubmitting(true);
    setErrors({});
    setFormError("");
    try {
      await api("/me/visits", {
        method: "POST",
        body: { propertyId: property.id, preferredDate: date, preferredTime: time, message },
      });
      setDone(true);
      notify("Visit requested. We'll notify you when the owner responds.", "success");
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setFormError(err.message);
      notify(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={done ? "Visit requested" : "Request a visit"}
      subtitle={done ? "The owner has been notified." : property.title}
      footer={
        done ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Keep browsing
            </button>
            <Link to="/dashboard/visits" className="btn btn-primary" onClick={onClose}>
              Track my visits
              <Icon name="arrow-right" size={15} />
            </Link>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" form="visit-form" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Sending…" : "Send request"}
              {!submitting && <Icon name="send" size={15} />}
            </button>
          </>
        )
      }
    >
      {done ? (
        <div className="visit-success">
          <span className="visit-success__icon">
            <Icon name="check" size={26} />
          </span>
          <h4>You're on the owner's list</h4>
          <p>
            Requested for <strong>{new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}</strong> at{" "}
            <strong>{time}</strong>. The owner usually responds within a day, and you'll see the update in your dashboard.
          </p>
          <div className="visit-success__meta">
            <span>{property.locality}</span>
            <span>{inr(property.rent)}/month</span>
            <span>{property.bhkLabel}</span>
          </div>
        </div>
      ) : (
        <form id="visit-form" className="visit-form" onSubmit={handleSubmit}>
          <div className="visit-form__property">
            <img src={property.image} alt="" />
            <div>
              <strong>{property.title}</strong>
              <span>
                {property.locality} · {inr(property.rent)}/month
              </span>
            </div>
          </div>

          {!user && (
            <div className="inline-note">
              <Icon name="info" size={16} />
              You'll be asked to sign in before sending the request.
            </div>
          )}

          {formError && (
            <p className="form-error">
              <Icon name="alert" size={15} /> {formError}
            </p>
          )}

          <div className="grid-2">
            <Field label="Preferred date" error={errors.preferredDate} htmlFor="visit-date">
              <input
                id="visit-date"
                type="date"
                value={date}
                min={todayISO()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </Field>
            <Field label="Preferred time" error={errors.preferredTime} htmlFor="visit-time">
              <select id="visit-time" value={time} onChange={(e) => setTime(e.target.value)}>
                {TIME_SLOTS.map((slot) => (
                  <option key={slot}>{slot}</option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Anything the owner should know?" hint="Optional" htmlFor="visit-message">
            <textarea
              id="visit-message"
              rows={3}
              maxLength={500}
              placeholder="I'm a student at SGSITS looking to move in next month…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </Field>

          <p className="fine-print">
            This is a demo listing. Visit requests are stored in the demo database and no real appointment is created.
          </p>
        </form>
      )}
    </Modal>
  );
}
