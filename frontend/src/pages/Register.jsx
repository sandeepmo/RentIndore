import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import Logo from "../components/Logo";
import { Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Register() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("role") === "owner" ? "owner" : "customer");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate() {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (form.phone && form.phone.replace(/\D/g, "").length < 10) next.phone = "Enter a 10-digit mobile number.";
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    if (form.confirm !== form.password) next.confirm = "Passwords don't match.";
    if (!agreed) next.agreed = "Please accept the demo terms to continue.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setBusy(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        role,
      });
      notify(`Welcome to RentIndore, ${user.name.split(" ")[0]}.`, "success");
      navigate(role === "owner" ? "/owner?new=1" : "/smart-match");
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page auth-page--register">
      <div className="auth-card">
        <div className="auth-card__head">
          <Link to="/" className="auth-card__logo"><Logo /></Link>
          <h1>Create your RentIndore account.</h1>
          <p>Save homes, compare true costs and keep every visit in one place.</p>
        </div>

        <div className="role-picker">
          <button
            type="button"
            className={role === "customer" ? "is-active" : ""}
            onClick={() => setRole("customer")}
          >
            <span className="role-picker__icon"><Icon name="search" size={18} /></span>
            <span>
              <strong>I'm looking for a home</strong>
              <small>Save, compare and request visits</small>
            </span>
            {role === "customer" && <Icon name="check" size={16} />}
          </button>
          <button
            type="button"
            className={role === "owner" ? "is-active" : ""}
            onClick={() => setRole("owner")}
          >
            <span className="role-picker__icon"><Icon name="building" size={18} /></span>
            <span>
              <strong>I have a property to rent</strong>
              <small>List it and manage visit requests</small>
            </span>
            {role === "owner" && <Icon name="check" size={16} />}
          </button>
        </div>

        {error && (
          <div className="form-error">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <Field label="Full name" error={errors.name} htmlFor="reg-name">
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              required
            />
          </Field>
          <div className="grid-2">
            <Field label="Email address" error={errors.email} htmlFor="reg-email">
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                required
              />
            </Field>
            <Field label="Mobile" hint="Optional" error={errors.phone} htmlFor="reg-phone">
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98xxx xxxxx"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid-2">
            <Field label="Password" hint="8+ characters" error={errors.password} htmlFor="reg-password">
              <input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a password"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                required
              />
            </Field>
            <Field label="Confirm password" error={errors.confirm} htmlFor="reg-confirm">
              <input
                id="reg-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={(e) => update("confirm", e.target.value)}
                required
              />
            </Field>
          </div>

          <label className={`checkbox-row ${errors.agreed ? "has-error" : ""}`}>
            <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setErrors((x) => ({ ...x, agreed: undefined })); }} />
            <span>
              I understand RentIndore is a demo product and all listings are sample data. I'll visit and verify any home
              before paying.
            </span>
          </label>
          {errors.agreed && <span className="field__error">{errors.agreed}</span>}

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? "Creating your account…" : role === "owner" ? "Create owner account" : "Create my account"}
            {!busy && <Icon name="arrow-right" size={16} />}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>

      <aside className="auth-aside auth-aside--register">
        <div className="auth-aside__image">
          <img src="/img/terrace.jpg" alt="Rooftop terrace in Indore" />
        </div>
        <div className="auth-aside__content">
          <span className="auth-aside__badge"><Icon name="pin" size={14} /> Made for Indore</span>
          <h2>Find a home that fits your life, not just your budget.</h2>
          <p>From Bhawarkua PGs to Nipania family flats — one brief, honest scores and a clear view of every cost.</p>
          <ul className="auth-aside__list">
            <li><Icon name="check" size={15} /> Save and compare up to three homes</li>
            <li><Icon name="check" size={15} /> See deposit and move-in costs upfront</li>
            <li><Icon name="check" size={15} /> Request visits without sharing your number</li>
          </ul>
          <p className="auth-aside__note">Owner accounts can list properties and manage visit requests from day one.</p>
        </div>
      </aside>
    </div>
  );
}
