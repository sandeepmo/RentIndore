import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import PropertyForm from "../components/PropertyForm";
import { TrendChart } from "../components/Charts";
import { Avatar, Badge, EmptyState, Field, LoadingBlock, Modal, StatCard } from "../components/ui";
import { api } from "../lib/api";
import { VISIT_STATUS } from "../lib/constants";
import { classNames, dateLabel, inr, timeAgo } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const TABS = [
  { key: "overview", label: "Overview", icon: "grid" },
  { key: "listings", label: "My listings", icon: "building" },
  { key: "visits", label: "Visit requests", icon: "calendar" },
  { key: "inquiries", label: "Inquiries", icon: "mail" },
];

const STATUS_TONE = { approved: "green", pending: "amber", rejected: "red" };
const STATUS_LABEL = { approved: "Live", pending: "In review", rejected: "Needs changes" };

export default function OwnerDashboard() {
  const { user } = useAuth();
  const { tab = "overview" } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [overview, setOverview] = useState(null);
  const [listings, setListings] = useState([]);
  const [visits, setVisits] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [visitModal, setVisitModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [replyDraft, setReplyDraft] = useState({});

  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing({ isNew: true });
      const next = new URLSearchParams(searchParams);
      next.delete("new");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [ov, ls, vs, iq] = await Promise.all([
        api("/owner/overview"),
        api("/owner/properties"),
        api("/owner/visits"),
        api("/owner/inquiries"),
      ]);
      setOverview(ov);
      setListings(ls.items);
      setVisits(vs.items);
      setInquiries(iq.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleAvailability(property) {
    try {
      const res = await api(`/owner/properties/${property.id}/availability`, {
        method: "PATCH",
        body: { isAvailable: !property.isAvailable },
      });
      notify(res.message, "success");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function markRented(property) {
    try {
      const res = await api(`/owner/properties/${property.id}/availability`, {
        method: "PATCH",
        body: { rented: true },
      });
      notify(`${property.title} marked as rented.`, "success");
      load();
      return res;
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function confirmDelete() {
    try {
      const res = await api(`/owner/properties/${deleteTarget.id}`, { method: "DELETE" });
      notify(res.message, "success");
      setDeleteTarget(null);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function respondVisit({ status, note, alternativeDate, alternativeTime }) {
    try {
      const res = await api(`/owner/visits/${visitModal.id}`, {
        method: "PATCH",
        body: { status, note, alternativeDate, alternativeTime },
      });
      notify(res.message, "success");
      setVisitModal(null);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function sendReply(inquiry) {
    const reply = replyDraft[inquiry.id];
    if (!reply?.trim()) {
      notify("Write a reply first.", "info");
      return;
    }
    try {
      const res = await api(`/owner/inquiries/${inquiry.id}`, { method: "PATCH", body: { reply } });
      notify(res.message, "success");
      setReplyDraft((d) => ({ ...d, [inquiry.id]: "" }));
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  }

  if (loading && !overview) return <LoadingBlock label="Opening your owner studio…" />;
  if (error) {
    return (
      <div className="container page">
        <EmptyState icon="alert" title="Couldn't load your owner dashboard" text={error} action={<button className="btn btn-primary" onClick={load}>Try again</button>} />
      </div>
    );
  }

  return (
    <div className="page dash owner-dash">
      <div className="container">
        <header className="dash-head">
          <div>
            <p className="eyebrow">Owner studio</p>
            <h1>Your properties, tenants and visits.</h1>
            <p>Everything you need to rent out a home in Indore, without the phone calls.</p>
          </div>
          <div className="dash-head__actions">
            <button type="button" className="btn btn-primary" onClick={() => setEditing({ isNew: true })}>
              <Icon name="plus" size={16} /> Add property
            </button>
            <Link to="/list-your-property" className="btn btn-outline">Owner guide</Link>
          </div>
        </header>

        <div className="dash-layout">
          <aside className="dash-side">
            <div className="dash-profile">
              <Avatar name={user?.name || "Owner"} tone={user?.avatarTone || "navy"} size={52} />
              <div>
                <strong>{user?.name}</strong>
                <span>{overview?.stats.listings} listing{overview?.stats.listings === 1 ? "" : "s"}</span>
                <Badge tone={user?.documentsVerified ? "green" : "amber"} dot>
                  {user?.documentsVerified ? "Verified owner" : "Docs pending"}
                </Badge>
              </div>
            </div>
            <nav className="dash-nav" aria-label="Owner dashboard sections">
              {TABS.map((item) => {
                const count =
                  item.key === "visits" ? visits.filter((v) => v.status === "pending").length :
                  item.key === "inquiries" ? inquiries.filter((i) => i.status === "new").length : null;
                return (
                  <Link
                    key={item.key}
                    to={item.key === "overview" ? "/owner" : `/owner/${item.key}`}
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
              <Icon name="shield-check" size={19} />
              <div>
                <strong>Get verified</strong>
                <p>Verified owners get more visit requests. Ask the demo admin to review your documents.</p>
              </div>
            </div>
          </aside>

          <main className="dash-main">
            {activeTab.key === "overview" && overview && (
              <>
                <div className="stat-grid">
                  <StatCard label="Live listings" value={overview.stats.active} icon="building" tone="teal" hint={`${overview.stats.listings} total`} />
                  <StatCard label="Listing views" value={overview.stats.views} icon="eye" tone="navy" hint="All time · demo" />
                  <StatCard label="Saves" value={overview.stats.saved} icon="heart" tone="amber" hint="Renters shortlisted" />
                  <StatCard label="Pending visits" value={overview.stats.pendingVisits} icon="calendar" tone="green" hint="Need a response" />
                </div>

                <div className="dash-two">
                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Listing performance</h2>
                        <p>Views and inquiries over the last six months (demo data).</p>
                      </div>
                    </div>
                    <TrendChart
                      labels={overview.performance.map((m) => m.label)}
                      series={[
                        { label: "Views", values: overview.performance.map((m) => m.views) },
                        { label: "Inquiries", values: overview.performance.map((m) => m.inquiries) },
                      ]}
                    />
                  </section>

                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Top listings</h2>
                        <p>By demo views.</p>
                      </div>
                      <Link to="/owner/listings" className="link-btn">Manage <Icon name="arrow-right" size={13} /></Link>
                    </div>
                    <div className="top-listings">
                      {overview.topListings.map((p, i) => (
                        <div key={p.id} className="top-listing">
                          <span className="top-listing__rank">{i + 1}</span>
                          <div className="top-listing__body">
                            <strong>{p.title}</strong>
                            <span>{inr(p.rent)}/mo · {p.saves} saves</span>
                          </div>
                          <span className="top-listing__views"><Icon name="eye" size={14} /> {p.views}</span>
                        </div>
                      ))}
                      {overview.topListings.length === 0 && <p className="muted">Add your first listing to see performance.</p>}
                    </div>
                  </section>
                </div>

                <section className="panel">
                  <div className="panel__head">
                    <div>
                      <h2>Recent visit requests</h2>
                      <p>Respond quickly — renters usually book the first home that replies.</p>
                    </div>
                    <Link to="/owner/visits" className="link-btn">All requests <Icon name="arrow-right" size={13} /></Link>
                  </div>
                  {overview.recentVisits.length ? (
                    <div className="visit-list">
                      {overview.recentVisits.map((v) => (
                        <div key={v.id} className="owner-visit-row">
                          <span className="owner-visit-row__avatar">{v.customerName?.slice(0, 1)}</span>
                          <div>
                            <strong>{v.customerName}</strong>
                            <span>{v.propertyTitle}</span>
                          </div>
                          <span className="owner-visit-row__when">{dateLabel(v.preferredDate)} · {v.preferredTime}</span>
                          <Badge tone={VISIT_STATUS[v.status]?.tone || "grey"} dot>{VISIT_STATUS[v.status]?.label || v.status}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">No visit requests yet.</p>
                  )}
                </section>
              </>
            )}

            {activeTab.key === "listings" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>My listings</h2>
                    <p>{listings.length} propert{listings.length === 1 ? "y" : "ies"} · approve, edit or mark as rented.</p>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing({ isNew: true })}>
                    <Icon name="plus" size={15} /> Add listing
                  </button>
                </div>

                {listings.length === 0 ? (
                  <EmptyState
                    icon="building"
                    title="No listings yet"
                    text="Add your first property and an admin will review it before it goes live."
                    action={<button type="button" className="btn btn-primary" onClick={() => setEditing({ isNew: true })}>Add a property</button>}
                  />
                ) : (
                  <div className="owner-listings">
                    {listings.map((p) => (
                      <article key={p.id} className="owner-listing">
                        <div className="owner-listing__media">
                          <img src={p.image} alt={p.title} />
                          <Badge tone={STATUS_TONE[p.status] || "grey"} dot>{STATUS_LABEL[p.status] || p.status}</Badge>
                        </div>
                        <div className="owner-listing__body">
                          <div className="owner-listing__title">
                            <div>
                              <h3>{p.title}</h3>
                              <p><Icon name="pin" size={13} /> {p.locality} · {p.bhkLabel} · {p.furnishing}</p>
                            </div>
                            <strong>{inr(p.rent)}<span>/mo</span></strong>
                          </div>
                          {p.status === "rejected" && p.rejectionNote && (
                            <p className="owner-listing__rejection"><Icon name="alert" size={14} /> {p.rejectionNote}</p>
                          )}
                          <div className="owner-listing__stats">
                            <span><Icon name="eye" size={14} /> {p.views} views</span>
                            <span><Icon name="heart" size={14} /> {p.saves} saves</span>
                            <span><Icon name="calendar" size={14} /> {p.visitCount} visits</span>
                            <span><Icon name="mail" size={14} /> {p.inquiryCount} inquiries</span>
                          </div>
                          <div className="owner-listing__actions">
                            <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditing(p)}>
                              <Icon name="edit" size={14} /> Edit
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleAvailability(p)}>
                              <Icon name={p.isAvailable ? "close" : "check"} size={14} />
                              {p.isAvailable ? "Pause availability" : "Mark available"}
                            </button>
                            {p.isAvailable && (
                              <button type="button" className="btn btn-ghost btn-sm" onClick={() => markRented(p)}>
                                <Icon name="key" size={14} /> Mark rented
                              </button>
                            )}
                            <button type="button" className="icon-btn icon-btn--danger" onClick={() => setDeleteTarget(p)} aria-label={`Delete ${p.title}`}>
                              <Icon name="trash" size={16} />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab.key === "visits" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Visit requests</h2>
                    <p>Accept, decline or propose a new time. The renter is notified instantly.</p>
                  </div>
                </div>
                {visits.length === 0 ? (
                  <EmptyState icon="calendar" title="No visit requests" text="When a renter requests a visit, it will appear here." />
                ) : (
                  <div className="visit-list">
                    {visits.map((v) => (
                      <article key={v.id} className="visit-card visit-card--owner">
                        <div className="visit-card__body">
                          <div className="visit-card__head">
                            <div className="visit-card__person">
                              <span className="visit-card__avatar">{v.customerName?.slice(0, 1)}</span>
                              <div>
                                <h3>{v.customerName}</h3>
                                <p>{v.propertyTitle}</p>
                              </div>
                            </div>
                            <Badge tone={VISIT_STATUS[v.status]?.tone || "grey"} dot>{VISIT_STATUS[v.status]?.label || v.status}</Badge>
                          </div>
                          <div className="visit-card__meta">
                            <span><Icon name="calendar" size={14} /> {dateLabel(v.preferredDate)}</span>
                            <span><Icon name="clock" size={14} /> {v.preferredTime}</span>
                            <span><Icon name="pin" size={14} /> {v.locality}</span>
                            <span><Icon name="send" size={14} /> {timeAgo(v.createdAt)}</span>
                          </div>
                          {v.message && <p className="visit-card__message">“{v.message}”</p>}
                          {v.status === "alternative" && v.alternativeDate && (
                            <p className="visit-card__note">
                              <Icon name="refresh" size={14} /> Proposed {dateLabel(v.alternativeDate)} at {v.alternativeTime}
                            </p>
                          )}
                          <div className="visit-card__actions">
                            <a href={`tel:${v.customerPhone || ""}`} className="btn btn-ghost btn-sm">
                              <Icon name="phone" size={14} /> {v.customerPhone || "Contact"}
                            </a>
                            {v.status === "pending" ? (
                              <>
                                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVisitModal({ ...v, mode: "reject" })}>
                                  Decline
                                </button>
                                <button type="button" className="btn btn-outline btn-sm" onClick={() => setVisitModal({ ...v, mode: "alternative" })}>
                                  <Icon name="refresh" size={14} /> Propose new time
                                </button>
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => setVisitModal({ ...v, mode: "accept" })}>
                                  <Icon name="check" size={14} /> Accept
                                </button>
                              </>
                            ) : (
                              <Link to={`/property/${v.propertyId}`} className="btn btn-outline btn-sm">View listing</Link>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab.key === "inquiries" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Customer inquiries</h2>
                    <p>Answer questions to turn interest into a visit.</p>
                  </div>
                </div>
                {inquiries.length === 0 ? (
                  <EmptyState icon="mail" title="No inquiries yet" text="Questions from renters will appear here." />
                ) : (
                  <div className="inquiry-list">
                    {inquiries.map((i) => (
                      <article key={i.id} className="inquiry-card">
                        <div className="inquiry-card__head">
                          <div>
                            <h3>{i.customerName} <span>· {i.propertyTitle}</span></h3>
                            <span>{i.customerEmail} · {timeAgo(i.createdAt)}</span>
                          </div>
                          <Badge tone={i.status === "replied" ? "green" : "amber"} dot>
                            {i.status === "replied" ? "Replied" : "New"}
                          </Badge>
                        </div>
                        <p className="inquiry-card__message">{i.message}</p>
                        {i.reply ? (
                          <div className="inquiry-card__reply">
                            <Icon name="send" size={15} />
                            <p>{i.reply}</p>
                          </div>
                        ) : (
                          <div className="inquiry-card__reply-box">
                            <textarea
                              rows={2}
                              maxLength={800}
                              placeholder="Reply to this renter…"
                              value={replyDraft[i.id] || ""}
                              onChange={(e) => setReplyDraft((d) => ({ ...d, [i.id]: e.target.value }))}
                            />
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => sendReply(i)}>
                              <Icon name="send" size={14} /> Send reply
                            </button>
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>

      <PropertyForm
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        property={editing && !editing.isNew ? editing : null}
        onSaved={load}
      />

      <Modal
        open={Boolean(visitModal)}
        onClose={() => setVisitModal(null)}
        title={
          visitModal?.mode === "accept" ? "Accept this visit"
          : visitModal?.mode === "reject" ? "Decline this visit"
          : "Propose another time"
        }
        subtitle={visitModal ? `${visitModal.customerName} · ${visitModal.propertyTitle}` : ""}
        footer={
          visitModal && (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setVisitModal(null)}>Cancel</button>
              <button type="submit" form="visit-response" className="btn btn-primary">
                {visitModal.mode === "accept" ? "Confirm visit" : visitModal.mode === "reject" ? "Decline request" : "Send new time"}
              </button>
            </>
          )
        }
      >
        {visitModal && (
          <VisitResponseForm visit={visitModal} onSubmit={respondVisit} />
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this listing?"
        subtitle={deleteTarget?.title}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Keep listing</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete permanently</button>
          </>
        }
      >
        <p className="modal-copy">
          This removes the listing, its saved-home records and visit requests from the demo database. This can't be
          undone.
        </p>
      </Modal>
    </div>
  );
}

function VisitResponseForm({ visit, onSubmit }) {
  const [note, setNote] = useState("");
  const [date, setDate] = useState(visit.alternativeDate || "");
  const [time, setTime] = useState(visit.alternativeTime || "5:00 PM");
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    if (visit.mode === "alternative" && (!date || !time)) {
      setError("Choose a new date and time.");
      return;
    }
    onSubmit({
      status: visit.mode === "accept" ? "accepted" : visit.mode === "reject" ? "rejected" : "alternative",
      note,
      alternativeDate: date,
      alternativeTime: time,
    });
  }

  return (
    <form id="visit-response" className="stack-4" onSubmit={submit}>
      <div className="visit-form__property">
        <img src={visit.propertyImage} alt="" />
        <div>
          <strong>{visit.propertyTitle}</strong>
          <span>{dateLabel(visit.preferredDate)} at {visit.preferredTime} · {visit.locality}</span>
        </div>
      </div>
      {visit.mode === "alternative" && (
        <div className="grid-2">
          <Field label="New date" error={error && !date ? error : ""}>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="New time">
            <select value={time} onChange={(e) => setTime(e.target.value)}>
              {["10:00 AM", "11:00 AM", "12:00 PM", "3:00 PM", "4:00 PM", "5:00 PM", "6:00 PM", "7:00 PM"].map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
        </div>
      )}
      <Field label="Note to the renter" hint="Optional" error={error && !date ? "" : ""}>
        <textarea
          rows={3}
          maxLength={400}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={visit.mode === "accept" ? "Ask for me at the gate — ground floor, left door." : "Let them know why or what to expect."}
        />
      </Field>
      {error && <p className="form-error"><Icon name="alert" size={15} /> {error}</p>}
      <p className="fine-print">This sends an in-app demo notification only. No SMS or email is sent.</p>
    </form>
  );
}
