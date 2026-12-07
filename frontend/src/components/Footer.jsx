import { Link } from "react-router-dom";

import Logo from "./Logo";
import { Icon } from "./Icons";

const COLUMNS = [
  {
    title: "Discover",
    links: [
      { label: "Explore properties", to: "/explore" },
      { label: "Smart Living Match", to: "/smart-match" },
      { label: "Popular localities", to: "/explore" },
      { label: "Compare homes", to: "/compare" },
    ],
  },
  {
    title: "Tools",
    links: [
      { label: "True rental cost", to: "/calculator" },
      { label: "How it works", to: "/how-it-works" },
      { label: "Saved homes", to: "/dashboard/saved" },
      { label: "Visit requests", to: "/dashboard/visits" },
    ],
  },
  {
    title: "For owners",
    links: [
      { label: "List your property", to: "/list-your-property" },
      { label: "Owner dashboard", to: "/owner" },
      { label: "Owner verification", to: "/how-it-works" },
      { label: "Pricing & support", to: "/list-your-property" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p className="footer__tagline">Find a home that fits your life, not just your budget.</p>
          <div className="footer__local">
            <Icon name="pin" size={16} />
            Built for Indore, Madhya Pradesh
          </div>
          <div className="footer__social">
            <a href="mailto:hello@rentindore.in" aria-label="Email RentIndore">
              <Icon name="mail" size={17} />
            </a>
            <a href="tel:+917314002020" aria-label="Call RentIndore">
              <Icon name="phone" size={17} />
            </a>
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title} className="footer__col">
            <h4>{col.title}</h4>
            {col.links.map((link) => (
              <Link key={link.label} to={link.to}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div className="container footer__demo">
        <Icon name="info" size={16} />
        <p>
          RentIndore is a demonstration product. Every listing, price, owner and verification badge shown here is demo
          data, not a real property. Commute times are clearly labelled estimates. Always verify documents and visit a
          home before paying any money.
        </p>
      </div>

      <div className="container footer__bottom">
        <p>© {new Date().getFullYear()} RentIndore. Made with care in Indore.</p>
        <div>
          <Link to="/how-it-works">Trust & safety</Link>
          <Link to="/how-it-works">Terms</Link>
          <Link to="/how-it-works">Privacy</Link>
        </div>
      </div>
    </footer>
  );
}
