import { useSession } from "../auth/SessionContext";
import SkillLinkAI from "../../components/common/SkillLinkAI";
import NotificationCenter, {NotificationCount} from "../../components/common/NotificationCenter";
import NotificationBell from "../../components/common/NotificationBell";
import { useMessages, createConversation, formatMessageTime } from "../auth/useMessages";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  Activity,
  Bell,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Clock3,
  Headphones,
  IndianRupee,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Star,
  UserRound,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { authRequest } from "../auth/authApi";
import "./ProfessionalDashboard.css";
import "../../components/common/StaticSidebar.css";
import { useBookings, bookingActivityTime, formatBookingPrice, getBookingStatusColor } from "../auth/useBookings";


const menuItems = [
  { label: "Overview", icon: Activity },
  { label: "Find jobs", icon: BriefcaseBusiness },
  { label: "My applications", icon: ClipboardList },
  { label: "My bookings", icon: CalendarDays },
  { label: "Messages", icon: MessageCircle },
  { label: "Notifications", icon: Bell },
  { label: "Earnings", icon: Wallet },
  { label: "Reviews", icon: Star },
  { label: "SkillLink AI", icon: Bot },
  { label: "Settings", icon: Settings },
  { label: "Help & support", icon: Headphones },
];


export default function ProfessionalDashboard() {
  const { user } = useSession();
  return <ProfessionalDashboardContent key={user.id} user={user} />;
}

function ProfessionalDashboardContent({ user }) {
  const navigate = useNavigate();
  const messaging = useMessages(user.id);
  const [openingChat, setOpeningChat] = useState(false);
  const openCustomerChat = async (customerId) => {
    if (!customerId || openingChat) return;
    setOpeningChat(true);
    try {
      const { conversation } = await createConversation(customerId);
      if (conversation) navigate(`/professional/messages?conversation=${encodeURIComponent(conversation.id)}`);
      else setNotice("Unable to open conversation. Please retry.");
    } catch (error) { setNotice(error.message || "Unable to open conversation."); } finally { setOpeningChat(false); }
  };
  const profile = { ...user, photo: user.profilePhoto || "", location: user.location || [user.city, user.district, user.state].filter(Boolean).join(", ") || user.address || "" };
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authRequest("/logout", {});
      navigate("/login", { replace: true });
    } catch (error) {
      setNotice(error.message || "Logout failed. Please try again.");
    } finally { setLoggingOut(false); }
  }
  const [activeMenu, setActiveMenu] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [available, setAvailable] = useState(
    user.availability === "available"
  );

  const { bookings, loading: bookingLoading, error: bookingError, busy: bookingBusy, changeStatus, refreshBookings, sendQuotation } = useBookings();
  const toJob = (item) => ({ ...item, icon: BriefcaseBusiness,
    category: item.service, title: item.service, description: item.note,
    distance: "Distance not calculated", time: "Time to be agreed",
    budget: formatBookingPrice(item.price ?? item.quotedPrice), urgent: false });
  const jobs = bookings.filter(item => item.status === "Pending").map(toJob);
  const quotedJobs = bookings.filter(item => item.status === "Quoted").map(toJob);
  const acceptedJobs = bookings.filter(item => item.status === "Accepted").map(toJob);
  const schedule = [...acceptedJobs].sort((a,b) => a.date.localeCompare(b.date)).map(item => ({...item, time: item.date, period: "Date"}));
  const [notice, setNotice] = useState("");
  const [quoteJob, setQuoteJob] = useState(null);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteNote, setQuoteNote] = useState("");
  const [quoteError, setQuoteError] = useState("");
  const openQuote = (job) => {
    setQuotePrice(""); setQuoteNote(""); setQuoteError(""); setQuoteJob(job);
  };
  const submitQuote = async (event) => {
    event.preventDefault();
    if (!quoteJob || bookingBusy) return;
    setQuoteError("");
    try {
      await sendQuotation(quoteJob.id, quotePrice, quoteNote);
      setQuoteJob(null);
      setNotice("Quotation sent. Awaiting customer approval.");
      setUnread(true);
    } catch (error) { setQuoteError(error.message || "Unable to send quotation."); }
  };

  const [topPanel, setTopPanel] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");

  const [unread, setUnread] = useState(true);

  const notifications = bookings.map(item => ({ id: item.id, text: `${item.customer}: ${item.service} — ${item.status}` }));
  useEffect(() => { if (bookings.length) setUnread(true); }, [bookings.length]);

  const [aiOpen, setAiOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  const [chat, setChat] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm SkillLink AI, your professional assistant. How can I help you today?",
    },
  ]);

  const name = profile.name?.trim() || "Professional";

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
      ? "Good afternoon"
      : "Good evening";

  const checks = [
    [
      "Basic information",
      profile.name &&
        profile.profession &&
        profile.location &&
        profile.phone &&
        profile.experience != null,
      40,
    ],
    ["Profile photo", profile.photo, 10],
    ["About yourself", profile.about, 15],
    ["Skills and services", profile.skills?.length, 15],
    ["Work experience", profile.work?.length, 10],
    ["Work portfolio", profile.gallery?.length, 10],
  ];

  const strength = checks.reduce(
    (total, item) => total + (item[1] ? item[2] : 0),
    0
  );

  const visibleJobs = jobs.filter((job) =>
    [
      job.title,
      job.category,
      job.location,
      job.description,
      job.customer,
    ]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase())
  );

  const recommended = [...jobs]
    .sort((a, b) => {
      const terms = [
        profile.profession,
        ...(Array.isArray(profile.skills)
          ? profile.skills
          : []),
      ].filter(
        (term) => typeof term === "string" && term.trim()
      );

      const score = (job) =>
        terms.filter((term) =>
          `${job.title} ${job.category} ${job.description}`
            .toLowerCase()
            .includes(term.toLowerCase())
        ).length;

      return score(b) - score(a);
    })
    .slice(0, 3);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setTopPanel("");
        setMobileOpen(false);
        setAiOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const openProfile = () => {
    setMobileOpen(false);
    navigate("/professional/profile");
  };

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

const selectMenu = (label) => {
  setMobileOpen(false);
  setNotice("");

  const routes = {
    "Overview": "/professional/dashboard",
    "Find jobs": "/professional/jobs",
    "My applications": "/professional/applications",
    "My bookings": "/professional/bookings",
    "Messages": "/professional/messages",
    "Notifications": "/professional/notifications",
    "Earnings": "/professional/earnings",
    "Reviews": "/professional/reviews",
    "My profile": "/professional/profile",
    "SkillLink AI": "/professional/ai",
    "Settings": "/professional/settings",
    "Help & support": "/professional/support",
  };

  if (label === "Overview") {
    setActiveMenu("Overview");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });

    return;
  }

  if (routes[label]) {
    navigate(routes[label]);
  }
};

  const toggleAvailability = () => {
    const next = !available;
    setAvailable(next);
    setNotice("Availability changed in this preview only. Database updates are pending.");
  };

  const handleJob = async (id, action) => {
    if (bookingBusy) return;
    const status = { decline: "Rejected", complete: "Completed", cancel: "Cancelled" }[action];
    if (!status) return;
    try {
      await changeStatus(id, status);
      setNotice(`Booking ${status.toLowerCase()} successfully.`);
      setUnread(true);
    } catch (error) { setNotice(error.message || "Unable to update booking."); }
  };

  const searchJobs = (event) => {
    event.preventDefault();

    setFilter(query.trim());
    setTopPanel("");
    setActiveMenu("Find jobs");

    scrollToSection("pro-jobs");
  };

  const sendAI = async (event) => {
    event.preventDefault();

    if (!question.trim() || busy) return;

    const messages = [
      ...chat,
      {
        role: "user",
        content: question.trim(),
      },
    ];

    setChat(messages);
    setQuestion("");
    setBusy(true);
    setAiError("");

    try {
      const response = await fetch("/api/skilllink-ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ messages }),
      });

      if (!response.ok) {
        throw new Error("AI unavailable");
      }

      const data = await response.json();

      if (!data.message?.content) {
        throw new Error("Empty AI response");
      }

      setChat([
        ...messages,
        {
          role: "assistant",
          content: data.message.content,
        },
      ]);
    } catch {
      setAiError(
        "SkillLink AI is not connected yet. Ollama backend integration is pending."
      );
    } finally {
      setBusy(false);
    }
  };

  const renderAvatar = () =>
    profile.photo ? (
      <img src={profile.photo} alt={name} />
    ) : (
      initials
    );

  const stats = [
    {
      title: "New job requests",
      value: String(jobs.length).padStart(2, "0"),
      description: "Pending customer requests",
      icon: BriefcaseBusiness,
    },
    {
      title: "Active bookings",
      value: String(acceptedJobs.length).padStart(2, "0"),
      description: "Accepted customer bookings",
      icon: CalendarDays,
    },
    {
      title: "Total earnings",
      value: `₹${Number(user.totalEarnings || 0).toLocaleString("en-IN")}`,
      description: "Lifetime earnings · Database",
      icon: IndianRupee,
    },
    {
      title: "Customer rating",
      value: user.totalReviews ? `${Number(user.rating || 0).toFixed(1)} ★` : "Not rated",
      description: `${user.totalReviews || 0} reviews · Database`,
      icon: Star,
    },
  ];

  return (
    <div className="pro-dashboard">

      {/* =====================================
          FIXED LEFT SIDEBAR
      ===================================== */}

      <aside
        className={`pro-sidebar ${
          mobileOpen ? "pro-sidebar-open" : ""
        }`}
      >
        <div className="pro-brand">
          <div className="pro-brand-mark">
            <Zap size={23} />
          </div>

          <div>
            <strong>SkillLink</strong>
            <span>PROFESSIONAL</span>
          </div>
        </div>

        <div className="pro-sidebar-label">
          WORKSPACE
        </div>

        <nav
          className="pro-nav"
          aria-label="Professional navigation"
        >
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.label}
                className={`pro-nav-item ${
                  activeMenu === item.label ? "active" : ""
                }`}
                onClick={() => selectMenu(item.label)}
              >
                <Icon size={19} />

                <span>{item.label}</span>
                {item.label === "Notifications" && <NotificationCount/>}{item.label === "Messages" && messaging.totalUnreadCount > 0 && <small>{messaging.totalUnreadCount}</small>}

                {item.label === "Find jobs" && (
                  <small>{jobs.length}</small>
                )}
              </button>
            );
          })}
        </nav>

        {/* Push account section to the bottom */}

        <div className="pro-sidebar-spacer" />

        {/* =====================================
            INDEPENDENT PROFILE CARD
        ===================================== */}

        <button type="button" className="pro-nav-item" onClick={logout} disabled={loggingOut} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "12px 14px", border: "1px solid rgba(240, 128, 128, 0.2)", borderRadius: "8px", background: "rgba(240, 128, 128, 0.08)", color: "#f08080", cursor: loggingOut ? "wait" : "pointer", font: "inherit", textAlign: "left", flexShrink: 0 }}>
          <LogOut size={19} />
          <span>{loggingOut ? "Logging out..." : "Logout"}</span>
        </button>

        <div className="pro-sidebar-profile">
          <button
            type="button"
            className="pro-account-card"
            onClick={openProfile}
            aria-label="Open professional profile"
          >
            <div className="pro-account-avatar">
              {renderAvatar()}
            </div>

            <div className="pro-account-copy">
              <strong>{name}</strong>

              <span>
                {profile.profession || "View my profile"}
              </span>
            </div>

            <ChevronRight size={18} />
          </button>
        </div>

        {/* =====================================
            SEPARATE COPYRIGHT SECTION
        ===================================== */}

        
        <footer className="pro-sidebar-footer">
          <p>© {new Date().getFullYear()} SkillLink</p>

          <span>Designed & Developed by</span>

          <strong>Team TheCore</strong>

          <small>All rights reserved.</small>
        </footer>
      </aside>

      {/* =====================================
          MAIN DASHBOARD
      ===================================== */}

      <main className="pro-main">

        {/* TOP NAVIGATION */}

        <header className="pro-topbar">
          <div className="pro-mobile-brand">
            <button
              className="pro-icon-button"
              aria-label="Toggle sidebar"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              <Menu size={21} />
            </button>

            <strong>SkillLink</strong>
          </div>

          <div className="pro-breadcrumb">
            Workspace
            <ChevronRight size={15} />
            <strong>{activeMenu}</strong>
          </div>

          <div className="pro-top-actions">

            {/* GLOBAL SEARCH */}
            <button
              type="button"
              className="pro-icon-button"
              aria-label="Search SkillLink"
              onClick={() => navigate("/professional/search")}
            >
              <Search size={21} />
            </button>

            {/* NOTIFICATIONS */}
            <NotificationBell role="professional" />

            {/* TOP PROFILE */}

            <button
              type="button"
              className="pro-top-user"
              onClick={openProfile}
            >
              <div className="pro-avatar">
                {renderAvatar()}
              </div>

              <span>{name}</span>

              <ChevronRight size={16} />
            </button>

            {/* TOP POPUPS */}

            {topPanel && (
              <>
                <button
                  className="pro-top-scrim"
                  aria-label="Close popup"
                  onClick={() => setTopPanel("")}
                />

                <section className="pro-top-popup">
                  <header>
                    <strong>
                      {topPanel === "search"
                        ? "Search opportunities"
                        : "Notifications"}
                    </strong>

                    <button
                      aria-label="Close"
                      onClick={() => setTopPanel("")}
                    >
                      <X size={19} />
                    </button>
                  </header>

                  {topPanel === "search" ? (
                    <form
                      className="pro-search-form"
                      onSubmit={searchJobs}
                    >
                      <input
                        autoFocus
                        aria-label="Search opportunities"
                        placeholder="Job title, skill or location"
                        value={query}
                        onChange={(event) =>
                          setQuery(event.target.value)
                        }
                      />

                      <button type="submit">
                        <Search size={17} />
                        Search
                      </button>
                    </form>
                  ) : (
                    <div className="pro-notification-list">
                      {notifications.map((item) => (
                        <div
                          className="pro-notification-item"
                          key={item.id}
                        >
                          <Bell size={18} />
                          <p>{item.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </header>

        <div className="pro-content">

          {/* WELCOME BANNER */}

          <section className="pro-welcome">
            <div>
              <p className="pro-eyebrow">
                {currentDate.toUpperCase()}
              </p>

              <h1>
                {greeting}, {name} <span>✦</span>
              </h1>

              <p>
                Manage your work, discover opportunities and
                grow your professional career.
              </p>
            </div>

            <div
              className={`pro-availability ${
                available ? "is-on" : "is-off"
              }`}
            >
              <div className="pro-availability-copy">
                <span className="pro-status-dot" />

                <div>
                  <strong>
                    {available
                      ? "You're available"
                      : "You're unavailable"}
                  </strong>

                  <small>
                    {available
                      ? "Available in this preview"
                      : "Availability turned off"}
                  </small>
                </div>
              </div>

              <button
                type="button"
                className="pro-toggle"
                aria-label="Toggle availability"
                aria-pressed={available}
                onClick={toggleAvailability}
              >
                <span />
              </button>
            </div>
          </section>

          {notice && (
            <div className="pro-notice" role="status">
              <span>{notice}</span>

              <button
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
              >
                <X size={18} />
              </button>
            </div>
          )}

          {/* PERFORMANCE STATISTICS */}

          <section className="pro-stats">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <article
                  className="pro-stat-card"
                  key={stat.title}
                >
                  <div className="pro-stat-top">
                    <span>{stat.title}</span>

                    <div className="pro-stat-icon">
                      <Icon size={21} />
                    </div>
                  </div>

                  <strong>{stat.value}</strong>

                  <small>{stat.description}</small>
                </article>
              );
            })}
          </section>

          {/* QUICK ACTIONS */}

          <section className="pro-section">
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  YOUR WORKSPACE
                </p>

                <h2>Quick actions</h2>

                <p>
                  Access your important tools in one place.
                </p>
              </div>
            </div>

            <div className="pro-quick-grid">
              {[
                [BriefcaseBusiness, "Explore jobs", "Find jobs"],
                [UserRound, "Update profile", "My profile"],
                [CalendarDays, "My schedule", "My bookings"],
                [Bot, "Ask SkillLink AI", "SkillLink AI"],
              ].map(([Icon, title, target]) => (
                <button
                  type="button"
                  key={title}
                  onClick={() => selectMenu(target)}
                >
                  <span>
                    <Icon size={24} />
                  </span>

                  <strong>{title}</strong>

                  <ChevronRight size={17} />
                </button>
              ))}
            </div>
          </section>

          <section className="pro-section">
            <div className="pro-section-heading">
              <div><p className="pro-eyebrow">CUSTOMER MESSAGING</p><h2>Recent conversations</h2><p>{messaging.totalUnreadCount} unread · {messaging.connected ? "Live connection" : "Live connection unavailable"}</p></div>
              <button className="pro-text-link" onClick={() => selectMenu("Messages")}>Open messages <ChevronRight size={17}/></button>
            </div>
            <div className="pro-panel">
              {messaging.error && <div role="alert">{messaging.error} <button className="pro-text-link" onClick={messaging.refreshConversations}>Retry</button></div>}
              {messaging.loading ? <p role="status">Loading conversations...</p> : !messaging.conversations.length ? <p className="pro-profile-hint">No customer conversations yet.</p> : messaging.conversations.slice(0, 4).map(conversation => (
                <button type="button" key={conversation.id} className="pro-application-row" style={{width:"100%",textAlign:"left",background:"transparent",border:"none",cursor:"pointer"}} onClick={() => navigate(`/professional/messages?conversation=${encodeURIComponent(conversation.id)}`)}>
                  <div className="pro-job-icon"><MessageCircle size={21}/></div>
                  <div style={{flex:1,minWidth:0,overflowWrap:"anywhere"}}><strong>{conversation.participant?.name || "Customer"}</strong><p>{conversation.lastMessageText || "Start a conversation"}</p><small>{formatMessageTime(conversation.lastMessageAt)}</small></div>
                  {conversation.unreadCount > 0 && <span className="pro-schedule-tag">{conversation.unreadCount} unread</span>}
                  <ChevronRight size={17}/>
                </button>
              ))}
            </div>
          </section>

          {/* NEW JOB REQUESTS */}

          <section className="pro-section" id="pro-jobs">
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  OPPORTUNITIES
                </p>

                <h2>New job requests</h2>

                <p>
                  Review booking requests sent directly by customers.
                </p>
              </div>

              <button
                className="pro-text-link"
                onClick={() => selectMenu("Find jobs")}
              >
                View all jobs
                <ChevronRight size={17} />
              </button>
            </div>

            {filter && (
              <div className="pro-notice">
                <span>
                  Search: {filter} · {visibleJobs.length} results
                </span>

                <button
                  onClick={() => {
                    setFilter("");
                    setQuery("");
                  }}
                >
                  Clear search
                </button>
              </div>
            )}

            {bookingLoading && <p role="status">Loading bookings...</p>}
            {bookingError && <div className="pro-notice" role="alert"><span>{bookingError}</span><button onClick={refreshBookings}>Retry</button></div>}
            <div className="pro-job-list">
              {bookingLoading || bookingError ? null : visibleJobs.length ? (
                visibleJobs.map((job) => {
                  const Icon = job.icon;

                  return (
                    <article
                      className="pro-job-card"
                      key={job.id}
                    >
                      <div className="pro-job-icon">
                        <Icon size={23} />
                      </div>

                      <div className="pro-job-main">
                        <div className="pro-job-title-row">
                          <span className="pro-job-category">
                            {job.category}
                          </span>

                          {job.urgent && (
                            <span className="pro-urgent">
                              URGENT
                            </span>
                          )}
                        </div>

                        <h3>{job.title}</h3>

                        <p className="pro-job-description">
                          {job.description}
                        </p>

                        <div className="pro-job-meta">
                          <span>
                            <UserRound size={15} />
                            {job.customer}
                          </span>

                          <span>
                            <MapPin size={15} />
                            {job.location} · {job.distance}
                          </span>

                          <span>
                            <CalendarDays size={15} />
                            {job.date}, {job.time}<small className="sln-booking-time">{bookingActivityTime(job)}</small>
                          </span>
                        </div>
                      </div>

                      <div className="pro-job-side">
                        <strong>{job.budget}</strong>

                        <small>Service pricing</small>

                        <div className="pro-job-actions">
                          <button type="button" className="pro-decline-button" disabled={openingChat || !job.customerId} onClick={() => openCustomerChat(job.customerId)}><MessageCircle size={16}/> Message</button>
                          <button
                            className="pro-decline-button" disabled={bookingBusy}
                            onClick={() =>
                              handleJob(job.id, "decline")
                            }
                          >
                            Decline
                          </button>

                          <button
                            className="pro-accept-button" disabled={bookingBusy}
                            onClick={() =>
                              openQuote(job)
                            }
                          >
                            <IndianRupee size={16} />
                            Send quotation
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="pro-empty-jobs">
                  <BriefcaseBusiness size={32} />

                  <strong>
                    {filter
                      ? "No matching jobs"
                      : "You're all caught up!"}
                  </strong>

                  <span>
                    New matching requests will appear here.
                  </span>
                </div>
              )}
            </div>
          </section>

          <section className="pro-section">
            <div className="pro-section-heading"><div><p className="pro-eyebrow">PRICE QUOTATIONS</p><h2>Awaiting customer approval</h2><p>{quotedJobs.length} submitted quotations</p></div></div>
            <div className="pro-panel">
              {!quotedJobs.length && <p className="pro-profile-hint">No outstanding quotations.</p>}
              {quotedJobs.map(job => <div className="pro-application-row" key={job.id}>
                <div className="pro-job-icon"><IndianRupee size={22}/></div>
                <div><strong>{job.customer} · {job.title}</strong><p>{job.date} · {job.budget}</p><small className="sln-booking-time">{bookingActivityTime(job)}</small><p>{job.quotationNote}</p><span className="pro-schedule-tag" style={getBookingStatusColor(job.status)}>{job.status}</span></div>
                <div><button className="pro-decline-button" disabled={openingChat || !job.customerId} onClick={() => openCustomerChat(job.customerId)}>Message</button> <button className="pro-decline-button" disabled={bookingBusy} onClick={() => handleJob(job.id, "cancel")}>Cancel</button></div>
              </div>)}
            </div>
          </section>
          {/* SCHEDULE AND PROFILE STRENGTH */}

          <div className="pro-lower-grid">
            <section className="pro-panel" id="pro-schedule">
              <div className="pro-panel-heading">
                <div>
                  <p className="pro-eyebrow">
                    YOUR BOOKINGS
                  </p>

                  <h2>Upcoming schedule</h2>
                </div>

                <CalendarDays size={23} />
              </div>

              {!schedule.length && <p className="pro-profile-hint">No accepted bookings yet.</p>}
              {schedule.map((item) => (
                <div
                  className="pro-schedule-item"
                  key={item.id}
                >
                  <div className="pro-schedule-time">
                    <strong>{item.time}</strong>
                    <span>{item.period}</span>
                  </div>

                  <div className="pro-schedule-line" />

                  <div className="pro-schedule-detail">
                    <strong>{item.title}</strong>

                    <span>
                      <UserRound size={13} />
                      {item.customer} · {item.location}
                    </span>
                  </div>

                  <span
                    className={`pro-schedule-tag ${
                      item.status === "Pending"
                        ? "pending"
                        : ""
                    }`}
                  >
                    {item.status}
                  </span>
                  <button className="pro-text-link" disabled={openingChat || !item.customerId} onClick={() => openCustomerChat(item.customerId)}><MessageCircle size={16}/> Message</button>
                </div>
              ))}
            </section>

            <section className="pro-panel">
              <div className="pro-panel-heading">
                <div>
                  <p className="pro-eyebrow">
                    PROFILE STRENGTH
                  </p>

                  <h2>Complete your profile</h2>
                </div>

                <span className="pro-profile-percent">
                  {strength}%
                </span>
              </div>

              <div className="pro-progress-track">
                <span
                  style={{ width: `${strength}%` }}
                />
              </div>

              <p className="pro-profile-hint">
                A complete profile helps customers understand
                your experience and services.
              </p>

              <div className="pro-checklist">
                {checks.map(([label, done]) => (
                  <div key={label}>
                    <span
                      className={
                        done
                          ? "pro-check-done"
                          : "pro-check-pending"
                      }
                    >
                      {done ? (
                        <Check size={13} />
                      ) : (
                        <Clock3 size={13} />
                      )}
                    </span>

                    {label}
                  </div>
                ))}
              </div>

              <button
                className="pro-complete-button"
                onClick={openProfile}
              >
                Complete my profile
                <ChevronRight size={17} />
              </button>
            </section>
          </div>

          {/* APPLICATIONS */}

          <section
            className="pro-section"
            id="pro-applications"
          >
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  TRACK YOUR WORK
                </p>

                <h2>Accepted bookings</h2>

                <p>
                  Manage accepted customer bookings.
                </p>
              </div>
            </div>

            <div className="pro-panel">
              {acceptedJobs.length ? (
                acceptedJobs.map((job) => (
                  <div
                    className="pro-application-row"
                    key={job.id}
                  >
                    <div className="pro-job-icon">
                      <ClipboardList size={22} />
                    </div>

                    <div>
                      <strong>{job.title}</strong>
                      <p>{job.location} · {job.budget}</p>
                      <span className="pro-schedule-tag" style={getBookingStatusColor(job.status)}>{job.status}</span>
                    </div>

                    <div className="pro-job-actions">
                      <button className="pro-decline-button" disabled={bookingBusy} onClick={() => handleJob(job.id, "cancel")}>Cancel</button>
                      <button className="pro-accept-button" disabled={bookingBusy} onClick={() => handleJob(job.id, "complete")}>Complete</button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="pro-empty-state">
                  <ClipboardList size={34} />

                  <h3>No accepted requests yet</h3>

                  <p>
                    Your accepted job requests will appear here.
                  </p>

                  <button
                    className="pro-primary-button"
                    onClick={() => selectMenu("Find jobs")}
                  >
                    Explore opportunities
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* EARNINGS AND ACTIVITY */}

          <div className="pro-lower-grid">
            <section className="pro-panel" id="pro-earnings">
              <div className="pro-panel-heading">
                <div>
                  <p className="pro-eyebrow">
                    FINANCIAL OVERVIEW · DEMO
                  </p>

                  <h2>Weekly earnings</h2>
                </div>

                <Wallet size={23} />
              </div>

              <strong className="pro-week-total">
                ₹4,250
              </strong>

              <p className="pro-profile-hint">
                Illustrative earnings, not actual transactions.
              </p>

              <div className="pro-week-chart">
                {[450, 700, 350, 900, 650, 800, 400].map(
                  (value, index) => (
                    <div key={index}>
                      <small>₹{value}</small>

                      <span
                        style={{
                          height: `${(value / 900) * 130}px`,
                        }}
                      />

                      <small>
                        {
                          [
                            "Mon",
                            "Tue",
                            "Wed",
                            "Thu",
                            "Fri",
                            "Sat",
                            "Sun",
                          ][index]
                        }
                      </small>
                    </div>
                  )
                )}
              </div>
            </section>

            <section className="pro-panel">
              <div className="pro-panel-heading">
                <div>
                  <p className="pro-eyebrow">
                    WORKSPACE UPDATES
                  </p>

                  <h2>Recent activity</h2>
                </div>

                <Activity size={23} />
              </div>

              {notifications.slice(0, 5).map((item) => (
                <div
                  className="pro-activity-row"
                  key={item.id}
                >
                  <Bell size={18} />
                  <span>{item.text}</span>
                </div>
              ))}
            </section>
          </div>

          {/* RECOMMENDED OPPORTUNITIES */}

          <section className="pro-section">
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  DISCOVER MORE
                </p>

                <h2>Recommended opportunities</h2>

                <p>
                  Pending customer requests prioritized using your
                  profession and skills.
                </p>
              </div>
            </div>

            <div className="pro-recommend-grid">
              {recommended.map((job) => {
                const Icon = job.icon;

                return (
                  <article
                    className="pro-panel pro-recommend-card"
                    key={job.id}
                  >
                    <div className="pro-job-icon">
                      <Icon size={24} />
                    </div>

                    <span className="pro-category-label">
                      {job.category}
                    </span>

                    <h3>{job.title}</h3>

                    <p>
                      <MapPin size={15} />
                      {job.location}
                    </p>

                    <strong>{job.budget}</strong>

                    <button
                      className="pro-complete-button"
                      onClick={() => {
                        setFilter(job.title);
                        scrollToSection("pro-jobs");
                      }}
                    >
                      View opportunity
                      <ChevronRight size={17} />
                    </button>
                  </article>
                );
              })}
            </div>

            {!recommended.length && (
              <div className="pro-panel">
                No available requests right now.
              </div>
            )}
          </section>

          {/* CUSTOMER REVIEWS */}

          <section className="pro-section" id="pro-reviews">
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  CUSTOMER TRUST
                </p>

                <h2>Your reputation</h2>

                <p>
                  Build lasting relationships with customers.
                </p>
              </div>
            </div>

            <div className="pro-panel pro-review-panel">
              <div className="pro-review-score">
                <strong>{user.totalReviews ? Number(user.rating || 0).toFixed(1) : "Not rated"}</strong>

                <div className="pro-stars">
                  {"★".repeat(Math.round(user.rating || 0)) + "☆".repeat(5 - Math.round(user.rating || 0))}
                </div>

                <p>{user.totalReviews || 0} reviews</p>
              </div>

              <div className="pro-review-description">
                <h3>Every great service builds trust.</h3>

                <p>
                  Respond professionally, complete your work on
                  time and encourage customers to share genuine
                  feedback.
                </p>

                <button
                  className="pro-primary-button"
                  onClick={openProfile}
                >
                  Improve my profile
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          </section>

          {/* PROFESSIONAL GROWTH */}

          <section className="pro-section">
            <div className="pro-section-heading">
              <div>
                <p className="pro-eyebrow">
                  GROW YOUR CAREER
                </p>

                <h2>Professional growth centre</h2>

                <p>
                  Improve your skills and unlock new opportunities.
                </p>
              </div>
            </div>

            <div className="pro-recommend-grid">
              {[
                [
                  ShieldCheck,
                  "Build customer trust",
                  "Showcase your experience, skills and completed projects.",
                  "My profile",
                ],
                [
                  Star,
                  "Grow your reputation",
                  "Deliver quality services and communicate professionally.",
                  "My profile",
                ],
                [
                  Bot,
                  "Learn new skills",
                  "Get career guidance and personalized learning suggestions.",
                  "SkillLink AI",
                ],
              ].map(([Icon, title, description, target]) => (
                <article
                  className="pro-panel pro-growth-card"
                  key={title}
                >
                  <div className="pro-job-icon">
                    <Icon size={25} />
                  </div>

                  <h3>{title}</h3>

                  <p>{description}</p>

                  <button
                    className="pro-complete-button"
                    onClick={() => selectMenu(target)}
                  >
                    Explore
                    <ChevronRight size={17} />
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* AI ASSISTANT BANNER */}

          <section className="pro-ai-banner">
            <div className="pro-ai-banner-icon">
              <Bot size={36} />
            </div>

            <div>
              <p className="pro-eyebrow">
                YOUR INTELLIGENT WORKSPACE
              </p>

              <h2>Meet SkillLink AI</h2>

              <p>
                Get assistance with career growth, skill
                development, profile improvement and job
                preparation.
              </p>
            </div>

            <button onClick={() => setAiOpen(true)}>
              Ask AI assistant
              <ChevronRight size={18} />
            </button>
          </section>

          {/* MAIN DASHBOARD COPYRIGHT */}

          <footer className="pro-footer">
            <h2>
              Skill<span>Link</span>
            </h2>

            <p>
              Connecting Skills. Creating Opportunities.
            </p>

            <div />

            <small>
              © {new Date().getFullYear()} SkillLink ·
              Team TheCore
            </small>

            <small>All rights reserved.</small>
          </footer>
        </div>
      </main>

      {/* MOBILE SIDEBAR OVERLAY */}

      {mobileOpen && (
        <button
          className="pro-mobile-scrim"
          aria-label="Close sidebar"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {quoteJob && (
        <div style={{position:"fixed",inset:0,zIndex:9999,background:"rgba(0,0,0,.65)",display:"grid",placeItems:"center",padding:16}}>
          <section role="dialog" aria-modal="true" aria-labelledby="pro-quote-title" className="pro-panel" style={{width:"100%",maxWidth:480,maxHeight:"90vh",overflowY:"auto",background:"#fff",color:"#17251e",boxShadow:"0 24px 80px rgba(0,0,0,.3)"}}>
            <div className="pro-panel-heading"><div><p className="pro-eyebrow">SERVICE PRICING</p><h2 id="pro-quote-title">Send quotation</h2></div><button type="button" className="pro-icon-button" aria-label="Close quotation" disabled={bookingBusy} onClick={() => setQuoteJob(null)}><X size={22}/></button></div>
            <p><strong>{quoteJob.customer} · {quoteJob.title}</strong></p><p>{quoteJob.date} · {quoteJob.location}</p><p style={{overflowWrap:"anywhere"}}>{quoteJob.description}</p>
            <form onSubmit={submitQuote} style={{display:"grid",gap:14,marginTop:18}}>
              <label style={{display:"grid",gap:6}}>Service price (₹)<input autoFocus required type="number" min="1" max="10000000" step="1" value={quotePrice} onChange={e=>setQuotePrice(e.target.value)} disabled={bookingBusy} style={{padding:12,border:"1px solid #b8c4bc",borderRadius:8,width:"100%",boxSizing:"border-box"}} placeholder="Enter amount"/></label>
              <label style={{display:"grid",gap:6}}>Quotation description (optional)<textarea rows={4} maxLength={2000} value={quoteNote} onChange={e=>setQuoteNote(e.target.value)} disabled={bookingBusy} style={{padding:12,border:"1px solid #b8c4bc",borderRadius:8,width:"100%",boxSizing:"border-box",resize:"vertical"}} placeholder="Explain service charges and materials"/></label>
              <small>Customer approval is required. No payment is collected.</small>
              {quoteError && <p role="alert" style={{color:"#b91c1c"}}>{quoteError}</p>}
              <div className="pro-job-actions"><button type="button" className="pro-decline-button" disabled={bookingBusy} onClick={()=>setQuoteJob(null)}>Cancel</button><button type="submit" className="pro-accept-button" disabled={bookingBusy || !quotePrice}><IndianRupee size={16}/>{bookingBusy ? "Sending..." : "Send quotation"}</button></div>
            </form>
          </section>
        </div>
      )}
      {/* FLOATING AI BUTTON */}

      <button
        className="pro-ai-fab"
        aria-label={
          aiOpen ? "Close SkillLink AI" : "Open SkillLink AI"
        }
        aria-expanded={aiOpen}
        onClick={() => setAiOpen(!aiOpen)}
      >
        {aiOpen ? <X size={26} /> : <Bot size={28} />}
      </button>

      {/* AI CHAT POPUP */}

      {aiOpen && (
        <section
          className="pro-ai-popup"
          aria-label="SkillLink AI assistant"
        >
          <header>
            <div className="pro-ai-header-icon">
              <Bot size={25} />
            </div>

            <div>
              <strong>SkillLink AI</strong>
              <small>Professional assistant</small>
            </div>

            <button
              aria-label="Close AI assistant"
              onClick={() => setAiOpen(false)}
            >
              <X size={22} />
            </button>
          </header>

          <SkillLinkAI role="professional" compact />
          </section>
      )}
    </div>
  );
}