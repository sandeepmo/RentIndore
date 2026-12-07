import { Link } from "react-router-dom";

import { Icon } from "../components/Icons";

export default function NotFound() {
  return (
    <div className="page notfound">
      <div className="container notfound__inner">
        <span className="notfound__code">404</span>
        <h1>This address doesn't exist.</h1>
        <p>Like a listing that's already been rented — it's gone. Let's get you back to the good ones.</p>
        <div className="notfound__actions">
          <Link to="/" className="btn btn-primary">Back home <Icon name="arrow-right" size={16} /></Link>
          <Link to="/explore" className="btn btn-outline">Explore homes</Link>
        </div>
      </div>
    </div>
  );
}
