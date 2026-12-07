import { Link, useLocation } from "react-router-dom";

import { Icon } from "./Icons";
import { useCompare } from "../context/CompareContext";

export default function CompareBar() {
  const { ids, clear } = useCompare();
  const location = useLocation();
  if (!ids.length || location.pathname === "/compare") return null;

  return (
    <div className="compare-bar">
      <div className="compare-bar__inner">
        <div className="compare-bar__left">
          <span className="compare-bar__icon">
            <Icon name="compare" size={18} />
          </span>
          <div>
            <strong>
              {ids.length} home{ids.length > 1 ? "s" : ""} selected
            </strong>
            <span>Compare rent, deposit, amenities and match score.</span>
          </div>
        </div>
        <div className="compare-bar__actions">
          <button type="button" className="btn btn-ghost btn-sm" onClick={clear}>
            Clear
          </button>
          <Link to="/compare" className="btn btn-primary btn-sm">
            Compare now
            <Icon name="arrow-right" size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
