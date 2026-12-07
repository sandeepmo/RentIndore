import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Icon } from "../components/Icons";
import PropertyCard from "../components/PropertyCard";
import { Avatar, Badge, EmptyState, LoadingBlock, StatCard } from "../components/ui";
import { api } from "../lib/api";
import { VISIT_STATUS } from "../lib/constants";
import { classNames, dateLabel, timeAgo } from "../lib/format";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const TABS = [
  { key: "overview", label: "Overview", icon: "grid" },
  { key: "saved", label: "Saved properties", icon: "heart" },
  { key: "visits", label: "My visit requests", icon: "calendar" },
  { key: "inquiries", label: "Booking inquiries", icon: "mail" },
  { key: "notifications", label: "Notifications", icon: "bell" },
  { key: "profile", label: "My profile", icon: "user" },
];

function StatusBadge({ status }) {
  const meta = VISIT_STATUS[status] || { label: status, tone: "grey" };
  return <Badge tone={meta.tone} dot>{meta.label}</Badge>;
}

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const { tab = "overview" } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();

  const [data, setData] = useState(null);
  const [saved, setSaved] = useState([]);
  const [visits, setVisits] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState({ name: "", phone: "", city: "", bio: "" });
  const [savingProfile, setSavingProfile] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [overview, savedData, visitData, inquiryData, notifData] = await Promise.all([
        api("/me/overview"),
        api("/me/favorites"),
        api("/me/visits"),
        api("/me/inquiries"),
        api("/me/notifications"),
      ]);
      setData(overview);
      setSaved(savedData.items);
      setVisits(visitData.items);
      setInquiries(inquiryData.items);
      setNotifications(notifData.items);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (user) setProfile({ name: user.name, phone: user.phone || "", city: user.city || "Indore", bio: user.bio || "" });
  }, [user]);

  const unread = notifications.filter((n) => !n.isRead).length;
  const activeTab = TABS.find((t) => t.key === tab) || TABS[0];

  async function markRead(notification) {
    try {
      if (!notification.isRead) {
        await api(`/me/notifications/${notification.id}/read`, { method: "POST" });
        setNotifications((list) => list.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)));
      }
      if (notification.link) navigate(notification.link);
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function markAllRead() {
    try {
      await api("/me/notifications/read-all", { method: "POST" });
      setNotifications((list) => list.map((n) => ({ ...n, isRead: true })));
      notify("All notifications marked as read.", "success");
    } catch (err) {
      notify(err.message, "error");
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api("/auth/me", { method: "PATCH", body: profile });
      updateUser(res.user);
      notify("Profile updated.", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingProfile(false);
    }
  }

  if (loading && !data) return <LoadingBlock label="Opening your dashboard…" />;

  if (error) {
    return (
      <div className="container page">
        <EmptyState icon="alert" title="Couldn't load your dashboard" text={error} action={<button className="btn btn-primary" onClick={load}>Try again</button>} />
      </div>
    );
  }

  const nextVisit = visits.find((v) => v.status === "accepted") || visits.find((v) => v.status === "pending");

  return (
    <div className="page dash">
      <div className="container">
        <header className="dash-head">
          <div>
            <p className="eyebrow">Your RentIndore</p>
            <h1>{user ? `Welcome back, ${user.name.split(" ")[0]}.` : "Your dashboard"}</h1>
            <p>Saved homes, visit updates and the details owners need — all in one place.</p>
          </div>
          <div className="dash-head__actions">
            <Link to="/smart-match" className="btn btn-primary">
              <Icon name="sparkles" size={16} /> Find a new match
            </Link>
            <Link to="/explore" className="btn btn-outline">Browse homes</Link>
          </div>
        </header>

        <div className="dash-layout">
          <aside className="dash-side">
            <div className="dash-profile">
              <Avatar name={user?.name || "Guest"} tone={user?.avatarTone} size={52} />
              <div>
                <strong>{user?.name}</strong>
                <span>{user?.email}</span>
                <Badge tone="teal">{user?.role}</Badge>
              </div>
            </div>
            <nav className="dash-nav" aria-label="Dashboard sections">
              {TABS.map((item) => {
                const count =
                  item.key === "saved" ? saved.length :
                  item.key === "visits" ? visits.filter((v) => ["pending", "alternative"].includes(v.status)).length :
                  item.key === "notifications" ? unread : null;
                return (
                  <Link
                    key={item.key}
                    to={item.key === "overview" ? "/dashboard" : `/dashboard/${item.key}`}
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
                <strong>Renting safely</strong>
                <p>Always visit a home and check ownership documents before paying a deposit.</p>
              </div>
            </div>
          </aside>

          <main className="dash-main">
            {activeTab.key === "overview" && (
              <>
                <div className="stat-grid">
                  <StatCard label="Saved homes" value={saved.length} icon="heart" tone="teal" hint="Your shortlist" />
                  <StatCard label="Active visits" value={visits.filter((v) => ["pending", "accepted", "alternative"].includes(v.status)).length} icon="calendar" tone="navy" hint="In progress" />
                  <StatCard label="Confirmed visits" value={visits.filter((v) => v.status === "accepted").length} icon="check" tone="green" hint="Ready to see" />
                  <StatCard label="Unread updates" value={unread} icon="bell" tone="amber" hint="From owners" />
                </div>

                <div className="dash-two">
                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Next up</h2>
                        <p>The visit closest to happening.</p>
                      </div>
                      <Link to="/dashboard/visits" className="link-btn">All visits <Icon name="arrow-right" size={13} /></Link>
                    </div>
                    {nextVisit ? (
                      <div className="next-visit">
                        <img src={nextVisit.propertyImage} alt="" />
                        <div className="next-visit__body">
                          <StatusBadge status={nextVisit.status} />
                          <h3>{nextVisit.propertyTitle}</h3>
                          <p><Icon name="pin" size={14} /> {nextVisit.locality}</p>
                          <div className="next-visit__when">
                            <Icon name="calendar" size={16} />
                            <strong>{dateLabel(nextVisit.preferredDate)}</strong>
                            <span>{nextVisit.preferredTime}</span>
                          </div>
                          {nextVisit.ownerNote && <p className="next-visit__note">“{nextVisit.ownerNote}”</p>}
                          <Link to={`/property/${nextVisit.propertyId}`} className="btn btn-outline btn-sm">
                            View home <Icon name="arrow-right" size={14} />
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <EmptyState
                        icon="calendar"
                        title="No visits lined up"
                        text="When you request a visit, you'll see the owner's response here."
                        action={<Link to="/explore" className="btn btn-primary btn-sm">Find a home</Link>}
                      />
                    )}
                  </section>

                  <section className="panel">
                    <div className="panel__head">
                      <div>
                        <h2>Latest updates</h2>
                        <p>Owner responses and match alerts.</p>
                      </div>
                      <button type="button" className="link-btn" onClick={markAllRead} disabled={unread === 0}>
                        Mark all read
                      </button>
                    </div>
                    <div className="notif-list notif-list--compact">
                      {notifications.slice(0, 4).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={classNames("notif", !n.isRead && "is-unread")}
                          onClick={() => markRead(n)}
                        >
                          <span className="notif__icon"><Icon name={n.kind === "success" ? "check" : n.kind === "match" ? "sparkles" : n.kind === "warning" ? "alert" : "info"} size={16} /></span>
                          <span className="notif__body">
                            <strong>{n.title}</strong>
                            <span>{n.body}</span>
                            <small>{timeAgo(n.createdAt)}</small>
                          </span>
                          {!n.isRead && <span className="notif__dot" />}
                        </button>
                      ))}
                      {notifications.length === 0 && <p className="muted">Nothing new right now.</p>}
                    </div>
                  </section>
                </div>

                <section className="panel">
                  <div className="panel__head">
                    <div>
                      <h2>Saved for later</h2>
                      <p>Homes you wanted to come back to.</p>
                    </div>
                    <Link to="/dashboard/saved" className="link-btn">See all {saved.length} <Icon name="arrow-right" size={13} /></Link>
                  </div>
                  {saved.length ? (
                    <div className="property-grid property-grid--three">
                      {saved.slice(0, 3).map((p) => (
                        <PropertyCard
                          key={p.id}
                          property={{ ...p, isSaved: true }}
                          onSavedChange={() => load()}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyState
                      icon="heart"
                      title="Your shortlist is empty"
                      text="Tap the heart on any home to keep it here while you decide."
                      action={<Link to="/explore" className="btn btn-primary btn-sm">Browse homes</Link>}
                    />
                  )}
                </section>
              </>
            )}

            {activeTab.key === "saved" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Saved properties</h2>
                    <p>{saved.length} home{saved.length === 1 ? "" : "s"} on your shortlist.</p>
                  </div>
                  <Link to="/compare" className="btn btn-outline btn-sm"><Icon name="compare" size={15} /> Compare</Link>
                </div>
                {saved.length ? (
                  <div className="property-grid property-grid--two">
                    {saved.map((p) => (
                      <PropertyCard key={p.id} property={{ ...p, isSaved: true }} onSavedChange={() => load()} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon="heart"
                    title="No saved homes yet"
                    text="Save a few homes and compare them side by side before you visit."
                    action={<Link to="/explore" className="btn btn-primary">Explore homes</Link>}
                  />
                )}
              </section>
            )}

            {activeTab.key === "visits" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Visit requests</h2>
                    <p>Track every request and the owner's response.</p>
                  </div>
                </div>
                {visits.length ? (
                  <div className="visit-list">
                    {visits.map((v) => (
                      <article key={v.id} className="visit-card">
                        <img src={v.propertyImage} alt="" />
                        <div className="visit-card__body">
                          <div className="visit-card__head">
                            <div>
                              <h3>{v.propertyTitle}</h3>
                              <p><Icon name="pin" size={13} /> {v.locality} · ₹{v.rent?.toLocaleString("en-IN")}/mo</p>
                            </div>
                            <StatusBadge status={v.status} />
                          </div>
                          <div className="visit-card__meta">
                            <span><Icon name="calendar" size={14} /> {dateLabel(v.preferredDate)}</span>
                            <span><Icon name="clock" size={14} /> {v.preferredTime}</span>
                            <span><Icon name="send" size={14} /> Requested {timeAgo(v.createdAt)}</span>
                          </div>
                          {v.message && <p className="visit-card__message">“{v.message}”</p>}
                          {v.ownerNote && (
                            <p className="visit-card__note"><Icon name="mail" size={14} /> Owner: {v.ownerNote}</p>
                          )}
                          {v.status === "alternative" && (
                            <div className="visit-card__alternative">
                              <Icon name="refresh" size={16} />
                              <span>New time proposed: <strong>{dateLabel(v.alternativeDate)} at {v.alternativeTime}</strong></span>
                            </div>
                          )}
                          <div className="visit-card__actions">
                            <Link to={`/property/${v.propertyId}`} className="btn btn-outline btn-sm">View home</Link>
                            <Link to={`/property/${v.propertyId}`} className="btn btn-ghost btn-sm">
                              Request another time
                            </Link>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon="calendar"
                    title="No visit requests yet"
                    text="Open any home and request a visit — the owner can accept, decline or suggest another time."
                    action={<Link to="/explore" className="btn btn-primary">Find a home to visit</Link>}
                  />
                )}
              </section>
            )}

            {activeTab.key === "inquiries" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Booking inquiries</h2>
                    <p>Questions you've sent to owners.</p>
                  </div>
                </div>
                {inquiries.length ? (
                  <div className="inquiry-list">
                    {inquiries.map((i) => (
                      <article key={i.id} className="inquiry-card">
                        <div className="inquiry-card__head">
                          <div>
                            <h3>{i.propertyTitle}</h3>
                            <span>{timeAgo(i.createdAt)}</span>
                          </div>
                          <Badge tone={i.status === "replied" ? "green" : "amber"} dot>
                            {i.status === "replied" ? "Owner replied" : "Awaiting reply"}
                          </Badge>
                        </div>
                        <p className="inquiry-card__message">{i.message}</p>
                        {i.reply && (
                          <div className="inquiry-card__reply">
                            <Icon name="mail" size={15} />
                            <p>{i.reply}</p>
                          </div>
                        )}
                        <Link to={`/property/${i.propertyId}`} className="link-btn">
                          View home <Icon name="arrow-right" size={13} />
                        </Link>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon="mail"
                    title="No inquiries yet"
                    text="Ask an owner about availability, negotiation or anything the listing doesn't answer."
                    action={<Link to="/explore" className="btn btn-primary">Browse homes</Link>}
                  />
                )}
              </section>
            )}

            {activeTab.key === "notifications" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>Notifications</h2>
                    <p>{unread} unread update{unread === 1 ? "" : "s"}.</p>
                  </div>
                  <button type="button" className="btn btn-outline btn-sm" onClick={markAllRead} disabled={unread === 0}>
                    <Icon name="check" size={15} /> Mark all read
                  </button>
                </div>
                {notifications.length ? (
                  <div className="notif-list">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        className={classNames("notif", !n.isRead && "is-unread")}
                        onClick={() => markRead(n)}
                      >
                        <span className="notif__icon"><Icon name={n.kind === "success" ? "check" : n.kind === "match" ? "sparkles" : n.kind === "warning" ? "alert" : "info"} size={17} /></span>
                        <span className="notif__body">
                          <strong>{n.title}</strong>
                          <span>{n.body}</span>
                          <small>{timeAgo(n.createdAt)}</small>
                        </span>
                        {!n.isRead && <span className="notif__dot" />}
                      </button>
                    ))}
                  </div>
                ) : (
                  <EmptyState icon="bell" title="No notifications" text="Owner responses and match alerts will appear here." />
                )}
              </section>
            )}

            {activeTab.key === "profile" && (
              <section className="panel">
                <div className="panel__head">
                  <div>
                    <h2>My profile</h2>
                    <p>Owners only see your name and the message you send with a visit request.</p>
                  </div>
                </div>
                <form className="profile-form" onSubmit={saveProfile}>
                  <div className="profile-form__avatar">
                    <Avatar name={user?.name} tone={user?.avatarTone} size={64} />
                    <div>
                      <strong>{user?.name}</strong>
                      <span>{user?.role} account · member since {user ? new Date(user.createdAt).getFullYear() : ""}</span>
                    </div>
                  </div>
                  <div className="grid-2">
                    <label className="field">
                      <span className="field__label">Full name</span>
                      <input value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} required />
                    </label>
                    <label className="field">
                      <span className="field__label">Email <small>Read only</small></span>
                      <input value={user?.email || ""} readOnly disabled />
                    </label>
                    <label className="field">
                      <span className="field__label">Mobile</span>
                      <input value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} placeholder="+91 98xxx xxxxx" />
                    </label>
                    <label className="field">
                      <span className="field__label">City</span>
                      <input value={profile.city} onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))} />
                    </label>
                  </div>
                  <label className="field">
                    <span className="field__label">About you <small>Optional</small></span>
                    <textarea
                      rows={3}
                      maxLength={400}
                      value={profile.bio}
                      onChange={(e) => setProfile((p) => ({ ...p, bio: e.target.value }))}
                      placeholder="A line about what you're looking for and when you plan to move."
                    />
                  </label>
                  <div className="profile-form__actions">
                    <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                      {savingProfile ? "Saving…" : "Save changes"}
                    </button>
                    <Link to="/dashboard" className="btn btn-ghost">Back to overview</Link>
                  </div>
                </form>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
