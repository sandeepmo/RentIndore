import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import Logo from "../components/Logo";
import { Field } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const ROLE_LABEL = { customer: "Customer", owner: "Owner", admin: "Admin" };

export default function Login() {
  const { login, user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    api("/auth/demo-accounts").then((d) => setAccounts(d.accounts)).catch(() => {});
  }, []);

  useEffect(() => {
    if (user && !busy) {
      navigate(next || (user.role === "owner" ? "/owner" : user.role === "admin" ? "/admin" : "/dashboard"), { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy("form");
    try {
      const logged = await login(email.trim(), password);
      notify(`Welcome back, ${logged.name.split(" ")[0]}.`, "success");
      navigate(next || (logged.role === "owner" ? "/owner" : logged.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  async function quickLogin(account) {
    setError("");
    setBusy(account.role);
    try {
      const logged = await login(account.email, account.password);
      notify(`Signed in as ${logged.name} (${ROLE_LABEL[logged.role]}).`, "success");
      navigate(logged.role === "owner" ? "/owner" : logged.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__head">
          <Link to="/" className="auth-card__logo"><Logo /></Link>
          <h1>Welcome back.</h1>
          <p>Sign in to see saved homes, visit updates and your Smart Match brief.</p>
        </div>

        {error && (
          <div className="form-error">
            <Icon name="alert" size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <Field label="Email address" htmlFor="login-email">
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Field label="Password" htmlFor="login-password">
            <div className="password-input">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                <Icon name={showPassword ? "eye" : "eye"} size={17} />
              </button>
            </div>
          </Field>
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy === "form"}>
            {busy === "form" ? "Signing in…" : "Sign in"}
            {busy !== "form" && <Icon name="arrow-right" size={16} />}
          </button>
        </form>

        <div className="auth-divider"><span>or explore with a demo account</span></div>

        <div className="demo-accounts">
          {accounts.map((account) => (
            <button
              key={account.role}
              type="button"
              className={`demo-account demo-account--${account.role}`}
              onClick={() => quickLogin(account)}
              disabled={Boolean(busy)}
            >
              <span className="demo-account__role">{ROLE_LABEL[account.role]}</span>
              <strong>{account.name}</strong>
              <small>{account.hint}</small>
              <span className="demo-account__go">
                {busy === account.role ? "Signing in…" : "Enter"} <Icon name="arrow-right" size={13} />
              </span>
            </button>
          ))}
        </div>
        <p className="fine-print fine-print--center">
          Demo accounts use the password <code>demo1234</code>.
        </p>

        <p className="auth-switch">
          New to RentIndore? <Link to="/register">Create an account</Link>
        </p>
      </div>

      <aside className="auth-aside">
        <div className="auth-aside__image">
          <img src="/img/living-2bhk.jpg" alt="Modern Indore apartment living room" />
        </div>
        <div className="auth-aside__content">
          <span className="auth-aside__badge"><Icon name="sparkles" size={14} /> Smart Living Match</span>
          <h2>Don't just find a house. Find your place.</h2>
          <p>One brief, six weighted factors and a ranked shortlist that tells you exactly why each home fits.</p>
          <div className="auth-aside__stats">
            <div><strong>18</strong><span>demo homes</span></div>
            <div><strong>10</strong><span>localities</span></div>
            <div><strong>6</strong><span>match factors</span></div>
          </div>
          <p className="auth-aside__note">RentIndore is a demonstration product built for Indore. All listings are demo data.</p>
        </div>
      </aside>
    </div>
  );
}
