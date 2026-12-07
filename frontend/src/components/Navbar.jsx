import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

import Logo from "./Logo";
import { Avatar } from "./ui";
import { Icon } from "./Icons";
import { useAuth } from "../context/AuthContext";
import { useCompare } from "../context/CompareContext";

const LINKS = [
  { to: "/explore", label: "Explore Properties" },
  { to: "/smart-match", label: "Smart Match" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/list-your-property", label: "List Your Property" },
];

function dashboardFor(user) {
  if (!user) return "/login";
  if (user.role === "owner") return "/owner";
  if (user.role === "admin") return "/admin";
  return "/dashboard";
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { ids } = useCompare();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setUserOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setUserOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  function handleLogout() {
    logout();
    setUserOpen(false);
    navigate("/");
  }

  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <div className="nav__inner container">
        <Link to="/" className="nav__brand" aria-label="RentIndore home">
          <Logo />
        </Link>

        <nav className="nav__links" aria-label="Primary">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `nav__link ${isActive ? "is-active" : ""}`}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav__actions">
          {ids.length > 0 && (
            <Link to="/compare" className="nav__compare" aria-label="Open comparison">
              <Icon name="compare" size={17} />
              <span>Compare</span>
              <span className="nav__compare-count">{ids.length}</span>
            </Link>
          )}

          {user ? (
            <div className="nav__user" ref={userRef}>
              <button
                type="button"
                className="nav__user-btn"
                onClick={() => setUserOpen((v) => !v)}
                aria-expanded={userOpen}
                aria-haspopup="menu"
              >
                <Avatar name={user.name} tone={user.avatarTone} size={36} />
                <span className="nav__user-name">{user.name.split(" ")[0]}</span>
                <Icon name="arrow-right" size={14} className="nav__chev" />
              </button>
              {userOpen && (
                <div className="user-menu" role="menu">
                  <div className="user-menu__head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                    <span className="user-menu__role">{user.role}</span>
                  </div>
                  <Link to={dashboardFor(user)} role="menuitem">
                    <Icon name="grid" size={16} /> Dashboard
                  </Link>
                  {user.role === "customer" && (
                    <Link to="/dashboard/saved" role="menuitem">
                      <Icon name="heart" size={16} /> Saved homes
                    </Link>
                  )}
                  {user.role === "customer" && (
                    <Link to="/dashboard/visits" role="menuitem">
                      <Icon name="calendar" size={16} /> Visit requests
                    </Link>
                  )}
                  {user.role === "owner" && (
                    <Link to="/owner/listings" role="menuitem">
                      <Icon name="building" size={16} /> My listings
                    </Link>
                  )}
                  {user.role === "admin" && (
                    <Link to="/admin/approvals" role="menuitem">
                      <Icon name="shield-check" size={16} /> Approvals
                    </Link>
                  )}
                  <button type="button" onClick={handleLogout} role="menuitem">
                    <Icon name="logout" size={16} /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm nav__login">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}

          <button
            type="button"
            className="nav__burger"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            <Icon name={menuOpen ? "close" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="nav__mobile">
          <nav aria-label="Mobile">
            {LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} className="nav__mobile-link">
                {link.label}
                <Icon name="arrow-right" size={16} />
              </NavLink>
            ))}
            <NavLink to="/calculator" className="nav__mobile-link">
              True Cost Calculator
              <Icon name="arrow-right" size={16} />
            </NavLink>
            {!user && (
              <div className="nav__mobile-cta">
                <Link to="/login" className="btn btn-outline btn-block">Login</Link>
                <Link to="/register" className="btn btn-primary btn-block">Get Started</Link>
              </div>
            )}
            {user && (
              <div className="nav__mobile-cta">
                <Link to={dashboardFor(user)} className="btn btn-primary btn-block">Open dashboard</Link>
                <button type="button" className="btn btn-ghost btn-block" onClick={handleLogout}>
                  Sign out
                </button>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
