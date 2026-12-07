import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import { BarsChart, DonutChart, TrendChart } from "../components/Charts";
import { Avatar, Badge, EmptyState, Field, LoadingBlock, Modal, StatCard } from "../components/ui";
import { api } from "../lib/api";
import { AMENITY_LABELS } from "../lib/constants";
import { classNames, dateLabel, inr, timeAgo } from "../lib/format";
import { useToast } from "../context/ToastContext";

const TABS = [
  { key: "overview", label: "Overview", icon: "chart" },
  { key: "approvals", label: "Approvals", icon: "shield-check" },
  { key: "imports", label: "Imports", icon: "doc" },
  { key: "users", label: "Users", icon: "users" },
  { key: "reports", label: "Reports", icon: "alert" },
];

const STATUS_TONE = { approved: "green", pending: "amber", rejected: "red" };

const IMPORT_TYPES = [
  "PG",
  "Hostel",
  "Co-living",
  "Single Room",
  "Shared Flat",
  "1 BHK",
  "2 BHK",
  "Independent House",
];

const GENDERS = ["Boys", "Girls", "Co-ed"];
const SHARING = ["Single", "Double", "Triple", "4 Sharing"];
const AMENITY_CHOICES = Object.entries(AMENITY_LABELS);

export default function AdminDashboard() {
  const { tab = "overview" } = useParams();
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState("");
  const [takeDownTarget, setTakeDownTarget] = useState(null);
  const [imports, setImports] = useState(null);
  const [importsLoading, setImportsLoading] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ov, props, people, reps, vs] = await Promise.all([
        api("/admin/overview"),
        api("/admin/properties"),
        api("/admin/users"),
        api("/admin/reports"),
        api("/admin/visits"),
      ]);
      setData(ov);
      setProperties(props.items);
      setUsers(people.items);
      setReports(reps.items);
      setVisits(vs.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadImports = useCallback(async () => {
    setImportsLoading(true);
    try {
      setImports(await api("/admin/imports"));
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setImportsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (activeTab.key === "imports" && !imports) loadImports();
  }, [activeTab.key, imports, loadImports]);

  function openEdit(item) {
    setEditTarget(item);
    setEditForm({
      title: item.title,
      locality: item.locality,
      propertyType: item.propertyType || "PG",
      rent: item.rent ?? "",
      deposit: item.deposit ?? "",
      gender: item.gender || "",
      sharingOptions: item.sharingOptions || [],
      foodIncluded: item.foodIncluded,
      amenities: item.amenities || [],
      address: item.address || "",
      images: (item.images || []).join("\n"),
      lat: item.lat ?? "",
      lng: item.lng ?? "",
      coordsVerified: item.coordsVerified,
      photoPermission: item.photoPermission || "pending",
      isAvailable: item.isAvailable === true ? "true" : item.isAvailable === false ? "false" : "",
    });
  }

  async function saveEdit(e) {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await api(`/admin/imports/${editTarget.id}`, {
        method: "PATCH",
        body: {
          ...editForm,
          rent: editForm.rent === "" ? null : Number(editForm.rent),
          deposit: editForm.deposit === "" ? null : Number(editForm.deposit),
          lat: editForm.lat === "" ? null : Number(editForm.lat),
          lng: editForm.lng === "" ? null : Number(editForm.lng),
          isAvailable: editForm.isAvailable === "" ? null : editForm.isAvailable === "true",
          images: editForm.images.split("\n").map((url) => url.trim()).filter(Boolean),
        },
      });
      notify(res.message, "success");
      setEditTarget(null);
      loadImports();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function setVerification(item, verificationStatus) {
    try {
      const res = await api(`/admin/imports/${item.id}`, { method: "PATCH", body: { verificationStatus } });
      notify(res.message, "success");
      loadImports();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function setStatus(property, status, note) {
    try {
      const res = await api(`/admin/properties/${property.id}/status`, { method: "PATCH", body: { status, note } });
      notify(res.message, "success");
      setRejectTarget(null);
      setRejectNote("");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function updateUser(user, payload) {
    try {
      const res = await api(`/admin/users/${user.id}`, { method: "PATCH", body: payload });
      notify(res.message, "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function resolveReport(report, status, takeDown = false) {
    try {
      const res = await api(`/admin/reports/${report.id}`, { method: "PATCH", body: { status, takeDown } });
      notify(res.message, "success");
      setTakeDownTarget(null);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  if (loading && !data) return <LoadingBlock label="Loading trust & safety data…" />;
  if (error) {
    return (
      <div className="container page">
        <EmptyState icon="alert" title="Couldn't load the admin panel" text={error} action={<button className="btn btn-primary" onClick={load}>Try again</button>} />
      </div>
    );
  }

  const filtered = statusFilter === "all" ? properties : properties.filter((p) => p.status === statusFilter);
  const pending = properties.filter((p) => p.status === "pending");
  const openReports = reports.filter((r) => r.status === "open");

  return (
    <div className="page dash admin-dash">
      <div className="container">
        <header className="dash-head">
          <div>
            <p className="eyebrow">RentIndore operations</p>
            <h1>Trust, listings and people.</h1>
            <p>Approve listings, verify documents and handle reports across the demo marketplace.</p>
          </div>
          <div className="dash-head__actions">
            <button type="button" className="btn btn-outline" onClick={load}>
              <Icon name="refresh" size={16} /> Refresh data
            </button>
            <Link to="/explore" className="btn btn-primary">View marketplace</Link>
          </div>
        </header>

        <div className="dash-layout">
          <aside className="dash-side">
            <div className="dash-profile">
              <Avatar name="RentIndore Ops" tone="navy" size={52} />
              <div>
                <strong>Trust & safety</strong>
                <span>admin@rentindore.in</span>
                <Badge tone="navy" dot>Admin</Badge>
              </div>
            </div>
            <nav className="dash-nav" aria-label="Admin sections">
              {TABS.map((item) => {
                const count =
                  item.key === "approvals" ? pending.length :
                  item.key === "reports" ? openReports.length : null;
                return (
                  <Link
                    key={item.key}
                    to={item.key === "overview" ? "/admin" : `/admin/${item.key}`}
                    className={classNames("dash-nav__item", activeTab.key === item.key && "is-active")}
                  >
                    <Icon name={item.icon} size={17} />
                    <span>{item.label}</span>
                    {count > 0 && <span className="dash-nav__count">{count}</span>}
                  </Link>
                );
              })}
            </nav>
            <div className="dash-side__help">
              <Icon name="info" size={19} />
              <div>
                <strong>Demo moderation</strong>
                <p>Approvals, verification and reports only affect this local demo database.</p>
              </div>
            </div>
          </aside>

          <main className="dash-main">
            {activeTab.key === "overview" && data && (
              <>
                <div className="stat-grid stat-grid--six">
                  <StatCard label="Total users" value={data.stats.totalUsers} icon="users" tone="navy" />
                  <StatCard label="Owners" value={data.stats.totalOwners} icon="building" tone="teal" />
                  <StatCard label="Listings" value={data.stats.totalListings} icon="home" tone="green" />
                  <StatCard label="Pending approvals" value={data.stats.pendingApprovals} icon="clock" tone="amber" />
                  <StatCard label="Visit requests" value={data.stats.visitRequests} icon="calendar" tone="plum" />
                  <StatCard label="Open reports" value={data.stats.openReports} icon="alert" tone="red" />
                </div>

                <div className="dash-two">
                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Marketplace trend</h2>
                        <p>Listings, visits and signups (demo data).</p>
                      </div>
                    </div>
                    <TrendChart
                      labels={data.trend.map((m) => m.label)}
                      series={[
                        { label: "Visits", values: data.trend.map((m) => m.visits) },
                        { label: "Signups", values: data.trend.map((m) => m.signups) },
                      ]}
                    />
                  </section>
                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Listings by locality</h2>
                        <p>Where supply is concentrated.</p>
                      </div>
                    </div>
                    <BarsChart
                      labels={data.byLocality.slice(0, 7).map((d) => d.label)}
                      values={data.byLocality.slice(0, 7).map((d) => d.value)}
                      label="Listings"
                      horizontal
                      height={260}
                    />
                  </section>
                </div>

                <div className="dash-two">
                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Supply by home type</h2>
                        <p>Demo listings across formats.</p>
                      </div>
                    </div>
                    <DonutChart
                      labels={data.byType.map((d) => d.label)}
                      values={data.byType.map((d) => d.value)}
                      height={250}
                    />
                  </section>

                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Needs attention</h2>
                        <p>Open reports and unverified owners.</p>
                      </div>
                      <Link to="/admin/reports" className="link-btn">Reports <Icon name="arrow-right" size={13} /></Link>
                    </div>
                    <div className="attention-list">
                      <div className="attention-row">
                        <span className="attention-row__icon"><Icon name="alert" size={16} /></span>
                        <div><strong>{openReports.length} open reports</strong><span>Listings flagged by renters</span></div>
                        <Link to="/admin/reports" className="link-btn">Review</Link>
                      </div>
                      <div className="attention-row">
                        <span className="attention-row__icon"><Icon name="doc" size={16} /></span>
                        <div><strong>{data.stats.pendingDocVerifications} document checks</strong><span>Owners waiting for verification</span></div>
                        <Link to="/admin/users" className="link-btn">Verify</Link>
                      </div>
                      <div className="attention-row">
                        <span className="attention-row__icon"><Icon name="building" size={16} /></span>
                        <div><strong>{data.stats.pendingApprovals} listings pending</strong><span>New homes waiting to go live</span></div>
                        <Link to="/admin/approvals" className="link-btn">Approve</Link>
                      </div>
                    </div>
                    <div className="admin-visits">
                      <h4>Recent visit activity</h4>
                      {visits.slice(0, 3).map((v) => (
                        <div key={v.id} className="admin-visit">
                          <span>{v.customerName}</span>
                          <span>{v.propertyTitle}</span>
                          <Badge tone={v.status === "accepted" ? "green" : v.status === "pending" ? "amber" : "grey"} dot>
                            {v.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </>
            )}

            {activeTab.key === "approvals" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Listing approvals</h2>
                    <p>Review new submissions and manage what's live.</p>
                  </div>
                  <div className="segmented segmented--sm">
                    {["pending", "approved", "rejected", "all"].map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={classNames(statusFilter === s && "is-active")}
                        onClick={() => setStatusFilter(s)}
                      >
                        {s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {filtered.length === 0 ? (
                  <EmptyState icon="shield-check" title="Nothing in this queue" text="Approved listings appear here once submitted." />
                ) : (
                  <div className="approval-list">
                    {filtered.map((p) => (
                      <article key={p.id} className="approval-card">
                        <img src={p.image} alt="" />
                        <div className="approval-card__body">
                          <div className="approval-card__head">
                            <div>
                              <h3>{p.title}</h3>
                              <p>{p.locality} · {p.bhkLabel} · {inr(p.rent)}/mo</p>
                            </div>
                            <Badge tone={STATUS_TONE[p.status] || "grey"} dot>{p.status}</Badge>
                          </div>
                          <div className="approval-card__meta">
                            <span><Icon name="user" size={13} /> {p.owner?.name}</span>
                            <span><Icon name="mail" size={13} /> {p.ownerEmail}</span>
                            <span><Icon name="pin" size={13} /> {p.address}</span>
                            <span><Icon name="clock" size={13} /> {timeAgo(p.createdAt)}</span>
                          </div>
                          <p className="approval-card__desc">{p.description?.slice(0, 180)}…</p>
                          <div className="approval-card__actions">
                            <Link to={`/property/${p.id}`} className="btn btn-ghost btn-sm">Preview listing</Link>
                            {p.status !== "approved" && (
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => setStatus(p, "approved")}>
                                <Icon name="check" size={14} /> Approve
                              </button>
                            )}
                            {p.status !== "rejected" && (
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setRejectTarget(p); setRejectNote(""); }}>
                                <Icon name="close" size={14} /> Reject
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab.key === "imports" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>External listing imports</h2>
                    <p>
                      Records from the supplied source extract. Nothing is RentIndore-verified until you verify it.
                    </p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={loadImports}>
                    <Icon name="refresh" size={15} /> Refresh
                  </button>
                </div>

                {importsLoading && !imports ? (
                  <LoadingBlock label="Loading import records…" />
                ) : imports ? (
                  <>
                    <div className="stat-grid stat-grid--six">
                      <StatCard label="Records in file" value={imports.summary.totalRecords} icon="doc" tone="navy" />
                      <StatCard label="Imported" value={imports.summary.imported} icon="home" tone="teal" />
                      <StatCard label="Duplicates skipped" value={imports.summary.duplicates} icon="compare" tone="grey" />
                      <StatCard label="No usable photo" value={imports.summary.missingPhotos} icon="alert" tone="amber" />
                      <StatCard label="Missing address" value={imports.summary.missingAddress} icon="pin" tone="amber" />
                      <StatCard label="Need geocoding" value={imports.summary.needsGeocoding} icon="map" tone="plum" />
                      <StatCard label="Pending verification" value={imports.summary.pendingVerification} icon="clock" tone="amber" />
                      <StatCard label="Verified" value={imports.summary.verified} icon="shield-check" tone="green" />
                    </div>

                    {imports.batch && (
                      <p className="fine-print">
                        <Icon name="info" size={13} /> Last import: {imports.batch.rowsTotal} rows read,{" "}
                        {imports.batch.imported} imported, {imports.batch.duplicates} duplicates,{" "}
                        {imports.batch.photosSupplied} photo URLs ({imports.batch.photosUnreachable} unreachable),{" "}
                        {imports.batch.needsGeocoding} awaiting geocoding — from {imports.batch.source} (
                        {imports.batch.fileName}).
                      </p>
                    )}

                    <div className="table-wrap">
                      <table className="admin-table import-table">
                        <thead>
                          <tr>
                            <th>Listing</th>
                            <th>Locality</th>
                            <th>Type</th>
                            <th>Rent</th>
                            <th>Details</th>
                            <th>Photos</th>
                            <th>Verification</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {imports.items.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <div className="import-table__title">
                                  <Link to={`/property/${item.id}`}>{item.title}</Link>
                                  <span>{item.sourceListingId}</span>
                                </div>
                              </td>
                              <td>{item.locality}</td>
                              <td>{item.propertyType}</td>
                              <td>{inr(item.rent)}</td>
                              <td>
                                <div className="import-flags">
                                  <Badge tone="grey">{item.gender || "Gender not listed"}</Badge>
                                  {item.foodIncluded && <Badge tone="teal">Food</Badge>}
                                  {item.isAvailable == null && <Badge tone="grey">Availability unknown</Badge>}
                                  {item.lat == null && <Badge tone="amber">No coordinates</Badge>}
                                </div>
                              </td>
                              <td>
                                <img className="import-photo" src={item.image} alt="" />
                              </td>
                              <td>
                                <Badge
                                  tone={
                                    item.verificationStatus === "verified"
                                      ? "green"
                                      : item.status === "rejected"
                                        ? "red"
                                        : "amber"
                                  }
                                  dot
                                >
                                  {item.status === "rejected" ? "rejected" : item.verificationStatus}
                                </Badge>
                              </td>
                              <td>
                                <div className="admin-table__actions">
                                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => openEdit(item)}>
                                    Edit
                                  </button>
                                  {item.verificationStatus !== "verified" && (
                                    <button type="button" className="btn btn-soft btn-xs" onClick={() => setVerification(item, "verified")}>
                                      Verify
                                    </button>
                                  )}
                                  {item.status !== "rejected" && (
                                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => setVerification(item, "rejected")}>
                                      Reject
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <EmptyState icon="doc" title="No import records" text="Run the importer to load external listings." />
                )}
              </section>
            )}

            {activeTab.key === "users" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Users & owners</h2>
                    <p>{users.length} accounts. Verify documents or suspend accounts.</p>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Role</th>
                        <th>Owner verified</th>
                        <th>Documents</th>
                        <th>Listings</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div className="admin-user">
                              <Avatar name={u.name} tone={u.avatarTone} size={34} />
                              <div>
                                <strong>{u.name}</strong>
                                <span>{u.email}</span>
                              </div>
                            </div>
                          </td>
                          <td><Badge tone={u.role === "owner" ? "teal" : u.role === "admin" ? "navy" : "grey"}>{u.role}</Badge></td>
                          <td>{u.ownerVerified ? <Badge tone="green" icon="check">Yes</Badge> : <span className="muted">—</span>}</td>
                          <td>{u.documentsVerified ? <Badge tone="green" icon="check">Verified</Badge> : <Badge tone="amber" dot>Pending</Badge>}</td>
                          <td>{u.listings}</td>
                          <td>{u.suspended ? <Badge tone="red" dot>Suspended</Badge> : <Badge tone="green" dot>Active</Badge>}</td>
                          <td>
                            <div className="admin-table__actions">
                              {u.role === "owner" && !u.documentsVerified && (
                                <button type="button" className="btn btn-soft btn-xs" onClick={() => updateUser(u, { documentsVerified: true })}>
                                  Verify docs
                                </button>
                              )}
                              {u.role !== "admin" && (
                                <button type="button" className="btn btn-ghost btn-xs" onClick={() => updateUser(u, { suspended: !u.suspended })}>
                                  {u.suspended ? "Restore" : "Suspend"}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {activeTab.key === "reports" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Reported properties</h2>
                    <p>Renter reports reviewed by trust & safety.</p>
                  </div>
                </div>
                {reports.length === 0 ? (
                  <EmptyState icon="shield-check" title="No reports" text="Reported listings will appear here." />
                ) : (
                  <div className="report-list">
                    {reports.map((r) => (
                      <article key={r.id} className="report-card">
                        <div className="report-card__head">
                          <div>
                            <h3>{r.propertyTitle}</h3>
                            <p>{r.locality} · reported by {r.reportedBy} · {timeAgo(r.createdAt)}</p>
                          </div>
                          <Badge tone={r.status === "open" ? "amber" : r.status === "resolved" ? "green" : "grey"} dot>{r.status}</Badge>
                        </div>
                        <p className="report-card__reason"><Icon name="alert" size={14} /> {r.reason}</p>
                        {r.details && <p className="report-card__details">“{r.details}”</p>}
                        <div className="report-card__actions">
                          <Link to={`/property/${r.propertyId}`} className="btn btn-ghost btn-sm">View listing</Link>
                          {r.status === "open" && (
                            <>
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => resolveReport(r, "dismissed")}>
                                Dismiss
                              </button>
                              <button type="button" className="btn btn-outline btn-sm" onClick={() => setTakeDownTarget(r)}>
                                Take down listing
                              </button>
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => resolveReport(r, "resolved")}>
                                <Icon name="check" size={14} /> Resolve
                              </button>
                            </>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject this listing"
        subtitle={rejectTarget?.title}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setRejectTarget(null)}>Cancel</button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => setStatus(rejectTarget, "rejected", rejectNote)}
            >
              Reject listing
            </button>
          </>
        }
      >
        <Field label="Reason for the owner" hint="Shown in their dashboard">
          <textarea
            rows={3}
            maxLength={300}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder="Photographs don't match the description, please re-upload."
          />
        </Field>
      </Modal>

      <Modal
        open={Boolean(takeDownTarget)}
        onClose={() => setTakeDownTarget(null)}
        title="Take down this listing?"
        subtitle={takeDownTarget?.propertyTitle}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setTakeDownTarget(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={() => resolveReport(takeDownTarget, "resolved", true)}>
              Take down & resolve
            </button>
          </>
        }
      >
        <p className="modal-copy">
          The listing will be removed from the marketplace and the owner will be notified. This is a demo moderation
          action.
        </p>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit imported listing"
        subtitle={editTarget?.source?.website}
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)}>Cancel</button>
            <button type="submit" form="import-edit-form" className="btn btn-primary" disabled={savingEdit}>
              {savingEdit ? "Saving…" : "Save changes"}
            </button>
          </>
        }
      >
        {editForm && (
          <form id="import-edit-form" className="import-edit-grid" onSubmit={saveEdit}>
            <Field label="Title" htmlFor="imp-title" className="field--wide">
              <input
                id="imp-title"
                value={editForm.title}
                maxLength={180}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
              />
            </Field>

            <Field label="Locality" htmlFor="imp-locality">
              <input
                id="imp-locality"
                value={editForm.locality}
                maxLength={80}
                onChange={(e) => setEditForm((f) => ({ ...f, locality: e.target.value }))}
              />
            </Field>

            <Field label="Property type" htmlFor="imp-type">
              <select
                id="imp-type"
                value={editForm.propertyType}
                onChange={(e) => setEditForm((f) => ({ ...f, propertyType: e.target.value }))}
              >
                {IMPORT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </Field>

            <Field label="Monthly rent (₹)" htmlFor="imp-rent">
              <input
                id="imp-rent"
                type="number"
                min="500"
                step="100"
                value={editForm.rent}
                onChange={(e) => setEditForm((f) => ({ ...f, rent: e.target.value }))}
              />
            </Field>

            <Field label="Deposit (₹)" hint="Leave blank if unknown" htmlFor="imp-deposit">
              <input
                id="imp-deposit"
                type="number"
                min="0"
                step="500"
                value={editForm.deposit}
                onChange={(e) => setEditForm((f) => ({ ...f, deposit: e.target.value }))}
              />
            </Field>

            <Field label="Gender preference" htmlFor="imp-gender">
              <select
                id="imp-gender"
                value={editForm.gender}
                onChange={(e) => setEditForm((f) => ({ ...f, gender: e.target.value }))}
              >
                <option value="">Not listed</option>
                {GENDERS.map((gender) => (
                  <option key={gender} value={gender}>{gender}</option>
                ))}
              </select>
            </Field>

            <Field label="Availability" htmlFor="imp-available">
              <select
                id="imp-available"
                value={editForm.isAvailable}
                onChange={(e) => setEditForm((f) => ({ ...f, isAvailable: e.target.value }))}
              >
                <option value="">Unknown</option>
                <option value="true">Available</option>
                <option value="false">Rented out</option>
              </select>
            </Field>

            <Field label="Full address" hint="Only if confirmed" htmlFor="imp-address" className="field--wide">
              <input
                id="imp-address"
                value={editForm.address}
                maxLength={220}
                onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
              />
            </Field>

            <Field
              label="Photo URLs"
              hint="One per line — only images you are authorised to publish"
              htmlFor="imp-images"
              className="field--wide"
            >
              <textarea
                id="imp-images"
                rows={3}
                value={editForm.images}
                onChange={(e) => setEditForm((f) => ({ ...f, images: e.target.value }))}
                placeholder="https://res.cloudinary.com/…/listing-1.jpg"
              />
            </Field>

            <Field label="Latitude" hint="Verified coordinates only" htmlFor="imp-lat">
              <input
                id="imp-lat"
                type="number"
                step="0.000001"
                value={editForm.lat}
                onChange={(e) => setEditForm((f) => ({ ...f, lat: e.target.value }))}
              />
            </Field>

            <Field label="Longitude" htmlFor="imp-lng">
              <input
                id="imp-lng"
                type="number"
                step="0.000001"
                value={editForm.lng}
                onChange={(e) => setEditForm((f) => ({ ...f, lng: e.target.value }))}
              />
            </Field>

            <div className="field field--wide">
              <span className="field__label">Exact pin</span>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={editForm.coordsVerified}
                  onChange={(e) => setEditForm((f) => ({ ...f, coordsVerified: e.target.checked }))}
                />
                <span>I have verified these coordinates — show an exact pin</span>
              </label>
            </div>

            <div className="field field--wide">
              <span className="field__label">Sharing options</span>
              <div className="import-checkboxes">
                {SHARING.map((option) => (
                  <label key={option}>
                    <input
                      type="checkbox"
                      checked={editForm.sharingOptions.includes(option)}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          sharingOptions: e.target.checked
                            ? [...f.sharingOptions, option]
                            : f.sharingOptions.filter((value) => value !== option),
                        }))
                      }
                    />
                    {option}
                  </label>
                ))}
              </div>
            </div>

            <div className="field field--wide">
              <span className="field__label">Amenities</span>
              <div className="import-checkboxes">
                {AMENITY_CHOICES.map(([key, label]) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={editForm.amenities.includes(key)}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          amenities: e.target.checked
                            ? [...f.amenities, key]
                            : f.amenities.filter((value) => value !== key),
                        }))
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <label className="check-row field--wide">
              <input
                type="checkbox"
                checked={editForm.foodIncluded === true}
                onChange={(e) => setEditForm((f) => ({ ...f, foodIncluded: e.target.checked }))}
              />
              <span>Food / mess included</span>
            </label>

            <Field label="Photo permission" htmlFor="imp-permission" className="field--wide">
              <select
                id="imp-permission"
                value={editForm.photoPermission}
                onChange={(e) => setEditForm((f) => ({ ...f, photoPermission: e.target.value }))}
              >
                <option value="pending">Pending — not cleared for reuse</option>
                <option value="authorised">Authorised — cleared for reuse</option>
              </select>
            </Field>

            <p className="fine-print field--wide">
              Saving changes keeps the listing live but does not mark it verified. Use Verify once you have
              independently confirmed the rent, address and photos.
            </p>
          </form>
        )}
      </Modal>
    </div>
  );
}
