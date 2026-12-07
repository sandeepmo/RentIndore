import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

import PropertyCard from "../components/PropertyCard";
import { Icon } from "../components/Icons";
import { EmptyState, Spinner } from "../components/ui";
import { api, queryString } from "../lib/api";
import { AMENITY_LABELS } from "../lib/constants";
import { classNames } from "../lib/format";

const QUICK_BUDGETS = [
  { label: "Under ₹8k", min: "", max: "8000" },
  { label: "₹8k – ₹15k", min: "8000", max: "15000" },
  { label: "₹15k – ₹25k", min: "15000", max: "25000" },
  { label: "₹25k+", min: "25000", max: "" },
];

const SORTS = [
  { key: "recommended", label: "Recommended" },
  { key: "rent_asc", label: "Rent: low to high" },
  { key: "rent_desc", label: "Rent: high to low" },
  { key: "newest", label: "Newest first" },
  { key: "rating", label: "Top rated" },
  { key: "match", label: "Match score" },
];

function parseList(value) {
  return value ? value.split(",").filter(Boolean) : [];
}

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState(false);
  const [view, setView] = useState("grid");
  const [matchNote, setMatchNote] = useState("");
  const searchRef = useRef(null);

  const [filters, setFilters] = useState(() => ({
    locality: params.get("locality") || "",
    types: parseList(params.get("type")),
    bhk: parseList(params.get("bhk")),
    furnishing: params.get("furnishing") || "",
    gender: params.get("gender") || "",
    sharing: parseList(params.get("sharing")),
    food: params.get("food") === "true",
    amenities: parseList(params.get("amenities")),
    minRent: params.get("minRent") || "",
    maxRent: params.get("maxRent") || "",
    available: params.get("available") === "true",
    q: params.get("q") || "",
    sort: params.get("sort") || "recommended",
  }));
  const [search, setSearch] = useState(filters.q);

  const savedPrefs = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("rentindore_match") || "null");
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    api("/meta").then(setMeta).catch(() => {});
  }, []);

  useEffect(() => {
    setFilters((f) => ({ ...f, q: params.get("q") || f.q }));
  }, [params]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setMatchNote("");
    try {
      if (filters.sort === "match" && savedPrefs) {
        const data = await api("/match", { method: "POST", body: savedPrefs });
        let results = data.results;
        if (filters.locality) results = results.filter((p) => p.locality === filters.locality);
        if (filters.types.length) results = results.filter((p) => filters.types.includes(p.propertyType));
        if (filters.amenities.length) results = results.filter((p) => filters.amenities.every((a) => p.amenities.includes(a)));
        if (filters.furnishing) results = results.filter((p) => p.furnishing === filters.furnishing);
        if (filters.gender) results = results.filter((p) => p.gender === filters.gender);
        if (filters.sharing.length)
          results = results.filter((p) => filters.sharing.every((option) => (p.sharingOptions || []).includes(option)));
        if (filters.food) results = results.filter((p) => p.foodIncluded);
        if (filters.q) {
          const term = filters.q.toLowerCase();
          results = results.filter((p) =>
            `${p.title} ${p.locality} ${p.propertyType} ${p.description || ""}`.toLowerCase().includes(term)
          );
        }
        setItems(results);
        setTotal(results.length);
        setPages(1);
        setPage(1);
        setMatchNote("Ordered by your saved Smart Match preferences.");
      } else {
        const qs = queryString({
          locality: filters.locality,
          type: filters.types,
          bhk: filters.bhk,
          furnishing: filters.furnishing,
          gender: filters.gender,
          sharing: filters.sharing,
          food: filters.food,
          amenities: filters.amenities,
          minRent: filters.minRent,
          maxRent: filters.maxRent,
          available: filters.available,
          q: filters.q,
          sort: filters.sort === "match" ? "recommended" : filters.sort,
          page,
          perPage: 9,
        });
        const data = await api(`/properties${qs}`);
        setItems(data.items);
        setTotal(data.total);
        setPages(data.pages);
        if (filters.sort === "match" && !savedPrefs) {
          setMatchNote("Complete Smart Match once to sort homes by your personal score.");
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters, page, savedPrefs]);

  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const next = {};
    if (filters.locality) next.locality = filters.locality;
    if (filters.types.length) next.type = filters.types.join(",");
    if (filters.bhk.length) next.bhk = filters.bhk.join(",");
    if (filters.furnishing) next.furnishing = filters.furnishing;
    if (filters.gender) next.gender = filters.gender;
    if (filters.sharing.length) next.sharing = filters.sharing.join(",");
    if (filters.food) next.food = "true";
    if (filters.amenities.length) next.amenities = filters.amenities.join(",");
    if (filters.minRent) next.minRent = filters.minRent;
    if (filters.maxRent) next.maxRent = filters.maxRent;
    if (filters.q) next.q = filters.q;
    if (filters.sort !== "recommended") next.sort = filters.sort;
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  function update(key, value) {
    setPage(1);
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function toggleIn(key, value) {
    setPage(1);
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));
  }

  function reset() {
    setFilters({
      locality: "",
      types: [],
      bhk: [],
      furnishing: "",
      gender: "",
      sharing: [],
      food: false,
      amenities: [],
      minRent: "",
      maxRent: "",
      available: false,
      q: "",
      sort: "recommended",
    });
    setSearch("");
    setPage(1);
    setDrawer(false);
  }

  const activeChips = [];
  if (filters.locality) activeChips.push({ key: "locality", label: filters.locality });
  filters.types.forEach((t) => activeChips.push({ key: "types", label: t, value: t }));
  filters.bhk.forEach((b) => activeChips.push({ key: "bhk", label: `${b} BHK`, value: b }));
  if (filters.furnishing) activeChips.push({ key: "furnishing", label: filters.furnishing });
  if (filters.gender) activeChips.push({ key: "gender", label: `${filters.gender} only` });
  filters.sharing.forEach((option) => activeChips.push({ key: "sharing", label: option, value: option }));
  if (filters.food) activeChips.push({ key: "food", label: "Food included" });
  filters.amenities.forEach((a) => activeChips.push({ key: "amenities", label: AMENITY_LABELS[a] || a, value: a }));
  if (filters.minRent || filters.maxRent)
    activeChips.push({ key: "budget", label: `₹${filters.minRent || 0} – ₹${filters.maxRent || "∞"}` });
  if (filters.q) activeChips.push({ key: "q", label: `“${filters.q}”` });
  if (filters.available) activeChips.push({ key: "available", label: "Available now" });

  function removeChip(chip) {
    if (chip.key === "budget") {
      setFilters((f) => ({ ...f, minRent: "", maxRent: "" }));
    } else if (chip.key === "q") {
      setSearch("");
      update("q", "");
    } else if (["types", "bhk", "amenities", "sharing"].includes(chip.key)) {
      toggleIn(chip.key, chip.value);
    } else if (chip.key === "available" || chip.key === "food") {
      update(chip.key, false);
    } else {
      update(chip.key, "");
    }
  }

  const showFilters = () => (
    <div className="filters__body">
      <div className="filters__head">
        <h3>Filters</h3>
        <div>
          <button type="button" className="link-btn" onClick={reset}>Clear all</button>
          <button type="button" className="filters__close" onClick={() => setDrawer(false)} aria-label="Close filters">
            <Icon name="close" size={18} />
          </button>
        </div>
      </div>

      <div className="filter-group">
        <h4>Locality</h4>
        <select value={filters.locality} onChange={(e) => update("locality", e.target.value)}>
          <option value="">All localities</option>
          {meta?.localityOptions.map((l) => (
            <option key={l.name} value={l.name}>{l.name} ({l.count})</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <h4>Monthly rent</h4>
        <div className="range-inputs">
          <label>
            <span>Min ₹</span>
            <input
              type="number"
              min="0"
              step="500"
              placeholder="0"
              value={filters.minRent}
              onChange={(e) => update("minRent", e.target.value)}
            />
          </label>
          <span className="range-inputs__dash">—</span>
          <label>
            <span>Max ₹</span>
            <input
              type="number"
              min="0"
              step="500"
              placeholder="Any"
              value={filters.maxRent}
              onChange={(e) => update("maxRent", e.target.value)}
            />
          </label>
        </div>
        <div className="quick-budgets">
          {QUICK_BUDGETS.map((b) => (
            <button
              key={b.label}
              type="button"
              className={classNames(
                "chip-toggle",
                filters.minRent === b.min && filters.maxRent === b.max && "is-active"
              )}
              onClick={() => {
                setPage(1);
                setFilters((f) => ({ ...f, minRent: b.min, maxRent: b.max }));
              }}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Property type</h4>
        <div className="check-list-filter">
          {meta?.propertyTypes.map((t) => (
            <label key={t.key} className="check-row">
              <input
                type="checkbox"
                checked={filters.types.includes(t.key)}
                onChange={() => toggleIn("types", t.key)}
              />
              <span>{t.label}</span>
              <Icon name={t.icon} size={15} />
            </label>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Bedrooms</h4>
        <div className="chip-row">
          {["1", "2", "3"].map((b) => (
            <button
              key={b}
              type="button"
              className={classNames("chip-toggle", filters.bhk.includes(b) && "is-active")}
              onClick={() => toggleIn("bhk", b)}
            >
              {b} BHK
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Furnishing</h4>
        <select value={filters.furnishing} onChange={(e) => update("furnishing", e.target.value)}>
          <option value="">Any furnishing</option>
          {meta?.furnishingOptions.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <h4>Gender preference</h4>
        <select value={filters.gender} onChange={(e) => update("gender", e.target.value)}>
          <option value="">Any</option>
          {meta?.genders.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <h4>Sharing</h4>
        <div className="chip-row">
          {meta?.sharingOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={classNames("chip-toggle", filters.sharing.includes(option) && "is-active")}
              onClick={() => toggleIn("sharing", option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <label className="switch-row">
        <span>
          <strong>Food / mess included</strong>
          <small>Only listings that mention meals</small>
        </span>
        <input type="checkbox" checked={filters.food} onChange={(e) => update("food", e.target.checked)} />
      </label>

      <div className="filter-group">
        <h4>Amenities</h4>
        <div className="check-list-filter">
          {meta?.amenities.slice(0, 10).map((a) => (
            <label key={a.key} className="check-row">
              <input
                type="checkbox"
                checked={filters.amenities.includes(a.key)}
                onChange={() => toggleIn("amenities", a.key)}
              />
              <span>{a.label}</span>
            </label>
          ))}
        </div>
      </div>

      <label className="switch-row">
        <span>
          <strong>Available now</strong>
          <small>Hide homes marked as rented</small>
        </span>
        <input
          type="checkbox"
          checked={filters.available}
          onChange={(e) => update("available", e.target.checked)}
        />
      </label>

      <button type="button" className="btn btn-primary btn-block filters__apply" onClick={() => setDrawer(false)}>
        Show {total} home{total === 1 ? "" : "s"}
      </button>
      <p className="filters__demo">
        <Icon name="info" size={14} /> Every listing is verified by RentIndore. Missing details are never guessed.
      </p>
    </div>
  );

  return (
    <div className="page explore">
      <div className="container">
        <header className="page-head">
          <div>
            <p className="eyebrow">Explore Indore</p>
            <h1>Find a home in the right part of the city.</h1>
            <p className="page-head__text">
              {loading ? "Searching homes…" : `${total} home${total === 1 ? "" : "s"} match your search`}
              {filters.locality ? ` in ${filters.locality}` : " across Indore"}.
            </p>
          </div>
          <div className="page-head__actions">
            <button type="button" className="btn btn-outline filters-trigger" onClick={() => setDrawer(true)}>
              <Icon name="filter" size={16} /> Filters
              {activeChips.length > 0 && <span className="count-dot">{activeChips.length}</span>}
            </button>
          </div>
        </header>

        <form
          className="explore-search"
          onSubmit={(e) => {
            e.preventDefault();
            update("q", search.trim());
          }}
        >
          <Icon name="search" size={18} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Search by title, locality or type — try “PG Bhawarkua”"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search homes"
          />
          <button type="submit" className="btn btn-primary btn-sm">Search</button>
        </form>

        <div className="explore-layout">
          <aside className={classNames("filters", drawer && "is-open")}>{showFilters()}</aside>
          {drawer && <div className="filters-scrim" onClick={() => setDrawer(false)} />}

          <section className="explore-results">
            <div className="results-bar">
              <div className="results-bar__chips">
                {activeChips.length === 0 && <span className="results-bar__hint">Showing everything in Indore</span>}
                {activeChips.map((chip) => (
                  <button key={`${chip.key}-${chip.label}`} type="button" className="filter-chip" onClick={() => removeChip(chip)}>
                    {chip.label}
                    <Icon name="close" size={12} />
                  </button>
                ))}
                {activeChips.length > 0 && (
                  <button type="button" className="link-btn" onClick={reset}>Clear all</button>
                )}
              </div>
              <div className="results-bar__controls">
                <label className="sort-select">
                  <Icon name="sliders" size={15} />
                  <select value={filters.sort} onChange={(e) => update("sort", e.target.value)} aria-label="Sort homes">
                    {SORTS.map((s) => (
                      <option key={s.key} value={s.key}>{s.label}</option>
                    ))}
                  </select>
                </label>
                <div className="view-toggle">
                  <button
                    type="button"
                    className={classNames(view === "grid" && "is-active")}
                    onClick={() => setView("grid")}
                    aria-label="Grid view"
                  >
                    <Icon name="grid" size={16} />
                  </button>
                  <button
                    type="button"
                    className={classNames(view === "list" && "is-active")}
                    onClick={() => setView("list")}
                    aria-label="List view"
                  >
                    <Icon name="list" size={16} />
                  </button>
                </div>
              </div>
            </div>

            {matchNote && (
              <div className="inline-note">
                <Icon name="sparkles" size={15} />
                {matchNote}
                {!savedPrefs && <a href="/smart-match">Start Smart Match</a>}
              </div>
            )}

            {loading ? (
              <div className="loading-block">
                <Spinner />
                <p>Looking through Indore homes…</p>
              </div>
            ) : error ? (
              <EmptyState
                icon="alert"
                title="We couldn't load homes"
                text={error}
                action={<button type="button" className="btn btn-primary" onClick={load}>Try again</button>}
              />
            ) : items.length === 0 ? (
              <EmptyState
                icon="search"
                title="No homes match those filters — yet"
                text="Try widening your budget, removing an amenity, or looking at a neighbouring locality."
                action={<button type="button" className="btn btn-primary" onClick={reset}>Reset filters</button>}
              />
            ) : (
              <>
                <div className={classNames("property-grid", view === "list" && "property-grid--list")}>
                  {items.map((property) => (
                    <PropertyCard
                      key={property.id}
                      property={property}
                      variant={view === "list" ? "list" : "grid"}
                      showMatch={Boolean(property.match)}
                    />
                  ))}
                </div>

                {pages > 1 && (
                  <nav className="pagination" aria-label="Pagination">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <Icon name="arrow-left" size={15} /> Previous
                    </button>
                    <div className="pagination__pages">
                      {Array.from({ length: pages }).map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          className={classNames("pagination__page", page === i + 1 && "is-active")}
                          onClick={() => setPage(i + 1)}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={page === pages}
                      onClick={() => setPage((p) => Math.min(pages, p + 1))}
                    >
                      Next <Icon name="arrow-right" size={15} />
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
