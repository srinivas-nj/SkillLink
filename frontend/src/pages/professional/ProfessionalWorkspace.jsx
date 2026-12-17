import { ProfessionalSettings, ProfessionalSupport } from "./ProfessionalTools";
import { useSession } from "../auth/SessionContext";
import SkillLinkAI from "../../components/common/SkillLinkAI";
import ProfessionalReviews from "./ProfessionalReviews";
import ProfessionalEarnings from "./ProfessionalEarnings";
import NotificationCenter, {NotificationCount} from "../../components/common/NotificationCenter";
import NotificationBell from "../../components/common/NotificationBell";
import { useJobs } from "../auth/useJobs";
import PremiumMessenger from "../../components/common/PremiumMessenger";
import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Bookmark,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Clock3,
  Headphones,
  LogOut,
  IndianRupee,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UserRound,
  Wallet,
  X,
  Zap,
} from "lucide-react";

import { authRequest } from "../auth/authApi";
import { useBookings, bookingActivityTime, formatBookingPrice, getBookingStatusColor } from "../auth/useBookings";
import { useMessages, createConversation } from "../auth/useMessages";
import "./ProfessionalWorkspace.css";
import "../../components/common/StaticSidebar.css";

const NAVIGATION = [
  ["Overview", Activity, "dashboard"],
  ["Find jobs", BriefcaseBusiness, "jobs"],
  ["My applications", ClipboardList, "applications"],
  ["My bookings", CalendarDays, "bookings"],
  ["Messages", MessageCircle, "messages"],
  ["Notifications", Bell, "notifications"],
  ["Earnings", Wallet, "earnings"],
  ["Reviews", Star, "reviews"],
  ["SkillLink AI", Bot, "ai"],
  ["Settings", Settings, "settings"],
  ["Help & support", Headphones, "support"],
];

const PAGE_INFO = {
 notifications:["Notifications","Stay updated with your service activity."],
  jobs: [
    "Find jobs",
    "Discover opportunities that match your expertise.",
  ],
  applications: [
    "My applications",
    "Manage and track your professional opportunities.",
  ],
  bookings: [
    "My bookings",
    "Organize your upcoming and completed services.",
  ],
  messages: [
    "Messages",
    "Stay connected with your customers.",
  ],
  earnings: [
    "My earnings",
    "Understand your income and financial performance.",
  ],
  reviews: [
    "Customer reviews",
    "Build your reputation through customer feedback.",
  ],
  ai: [
    "SkillLink AI",
    "Your intelligent professional assistant.",
  ],
  settings: [
    "Settings",
    "Personalize your professional workspace.",
  ],
  support: [
    "Help & support",
    "Find answers and get assistance.",
  ],
  search: [
    "Search SkillLink",
    "Find opportunities and workspace features.",
  ],
};

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() =>
    read(key, fallback)
  );

  const update = (next) => {
    const result =
      typeof next === "function" ? next(value) : next;

    localStorage.setItem(key, JSON.stringify(result));
    setValue(result);
  };

  return [value, update];
}

const money = (amount) =>
  `₹${amount.toLocaleString("en-IN")}`;

export default function ProfessionalWorkspace() {
  const { user } = useSession();
  return <WorkspaceContent key={user.id} user={user} />;
}

function WorkspaceContent({ user }) {
  const navigate = useNavigate();
  const { section = "jobs" } = useParams();

  const page = PAGE_INFO[section] ? section : "jobs";

  const profile = { ...user, photo: user.profilePhoto || "", available: user.availability === "available" };
  const { bookings, loading: bookingsLoading, error: bookingsError, busy: bookingBusy, refreshBookings, changeStatus, sendQuotation } = useBookings();
  const name = profile.name || "Professional";

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const [saved, setSaved] = useStoredState(
    `skilllinkSavedJobs:${user.id}`,
    []
  );

  const jobsApi = useJobs();
  const applications = jobsApi.applications;
  const JOBS = jobsApi.jobs.map(j=>({...j,type:"Service request",skills:[j.category],min:j.budget??0,max:j.budget??0}));
  const [applicationPrice,setApplicationPrice]=useState("");
  const [applicationMessage,setApplicationMessage]=useState("");
  const [applicationAvailability,setApplicationAvailability]=useState("");
  const [applicationError,setApplicationError]=useState("");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("All");
  const [jobType, setJobType] = useState("All");
  const [sort, setSort] = useState("Recommended");
  const [savedOnly, setSavedOnly] = useState(false);

  const [selectedJob, setSelectedJob] = useState(null);
  const [notice, setNotice] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    if (loggingOut || !window.confirm("Log out of SkillLink?")) return;
    setLoggingOut(true);
    try {
      await authRequest("/logout", {});
      navigate("/login", { replace: true });
    } catch (error) {
      setNotice(error.message || "Logout failed. Please try again.");
    } finally { setLoggingOut(false); }
  }
  const [mobile, setMobile] = useState(false);
  const [topPanel, setTopPanel] = useState("");
  const [globalQuery, setGlobalQuery] = useState("");

  const [aiOpen, setAiOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);

  const [chat, setChat] = useState([
    {
      role: "assistant",
      content:
        "Hello! I am SkillLink AI. Ask me about career growth, skills or job preparation.",
    },
  ]);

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
    } catch (error) { setQuoteError(error.message || "Unable to send quotation."); }
  };

  const [bookingTab, setBookingTab] =
    useState("All");
  const visibleBookings = bookings.filter(item => bookingTab === "All" ||
    (bookingTab === "Upcoming" ? item.status === "Accepted" : item.status === bookingTab));
  async function handleBooking(id, status) {
    if (bookingBusy) return;
    if (["Cancelled", "Rejected", "Completed"].includes(status) && !window.confirm(`Mark this booking as ${status.toLowerCase()}?`)) return;
    try {
      await changeStatus(id, status);
      setNotice(`Booking ${status.toLowerCase()} successfully.`);
    } catch (err) { setNotice(err.message || "Unable to update booking."); }
  }

  const messaging = useMessages(user.id);
  const [params, setParams] = useSearchParams();
  const chatId = params.get("conversation");
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    const target = page === "messages" ? chatId : null;
    if (target !== messaging.activeConversationId) messaging.selectConversation(target);
  }, [page, chatId, messaging.activeConversationId, messaging.selectConversation]);
  async function openCustomerChat(customerId) {
    if (!customerId || opening) return;
    setOpening(true);
    try {
      const data = await createConversation(customerId);
      await messaging.refreshConversations();
      navigate(`/professional/messages?conversation=${encodeURIComponent(data.conversation.id)}`);
    } catch (err) { setNotice(err.message); }
    finally { setOpening(false); }
  }
  const go = (target) => {
    setQuoteJob(null);
    setMobile(false);
    setTopPanel("");
    setNotice("");

    navigate(`/professional/${target}`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const notify = (text) => setNotice(text);

  const toggleSave = (id) => {
    const exists = saved.includes(id);

    setSaved(
      exists
        ? saved.filter((item) => item !== id)
        : [...saved, id]
    );

    notify(
      exists
        ? "Job removed from saved opportunities."
        : "Job saved successfully."
    );
  };

  const hasApplied = (id) =>
    applications.some((item) => item.jobId === id);

  const apply = async (job) => {
    if(hasApplied(job.id)||jobsApi.busy)return;
    setApplicationError("");
    try { await jobsApi.apply(job.id,{price:Number(applicationPrice),message:applicationMessage,availability:applicationAvailability});setSelectedJob(null);notify("Application submitted successfully."); }
    catch(e){setApplicationError(e.message);}
  };
  const withdraw = async (id) => {
    if(!window.confirm("Withdraw this application? You cannot apply again for this request in this version."))return;
    try{await jobsApi.withdraw(id);notify("Application withdrawn.");}catch(e){notify(e.message);}
  };
  const openJob = job => {setApplicationPrice(job.budget>0?String(job.budget):"");setApplicationMessage("");setApplicationAvailability("");setApplicationError("");setSelectedJob(job);};
  const requestedJobId = params.get("job");
  useEffect(() => {
    if (page !== "jobs" || !requestedJobId || jobsApi.loading || jobsApi.error) return;
    const job = JOBS.find(j => String(j.id) === requestedJobId);
    if (job) openJob(job);
    else setNotice("This job is no longer available for your profession.");
    setParams(previous => { const next = new URLSearchParams(previous); next.delete("job"); return next; }, { replace: true });
  }, [page, requestedJobId, jobsApi.loading, jobsApi.error, jobsApi.jobs]);
  const matchScore = (job) => {
    const terms = [
      profile.profession,
      ...(Array.isArray(profile.skills)
        ? profile.skills
        : []),
    ].filter((term) => typeof term === "string" && term);

    const text =
      `${job.title} ${job.category} ${job.skills.join(" ")}`
        .toLowerCase();

    return terms.filter((term) =>
      text.includes(term.toLowerCase())
    ).length;
  };

  const filteredJobs = JOBS.filter((job) => {
    const text =
      `${job.title} ${job.category} ${job.description} ${job.skills.join(" ")}`
        .toLowerCase();

    return (
      text.includes(query.toLowerCase()) &&
      job.location
        .toLowerCase()
        .includes(location.toLowerCase()) &&
      (category === "All" || job.category === category) &&
      (jobType === "All" || job.type === jobType) &&
      (!savedOnly || saved.includes(job.id))
    );
  }).sort((a, b) => {
    if (sort === "Highest payment") return b.max - a.max;
    if (sort === "Lowest payment") return a.min - b.min;

    return matchScore(b) - matchScore(a);
  });

  const sendAI = async (event) => {
    event.preventDefault();

    if (!question.trim() || busy) return;

    const messages = [
      ...chat,
      { role: "user", content: question.trim() },
    ];

    setChat(messages);
    setQuestion("");
    setBusy(true);

    try {
      const response = await fetch(
        "/api/skilllink-ai/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ messages }),
        }
      );

      if (!response.ok) throw new Error();

      const data = await response.json();

      if (!data.message?.content) throw new Error();

      setChat([
        ...messages,
        {
          role: "assistant",
          content: data.message.content,
        },
      ]);
    } catch {
      setChat([
        ...messages,
        {
          role: "assistant",
          content:
            "The AI backend is not connected yet. Ollama integration is pending.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const Avatar = () => (
    <div className="pw-avatar">
      {profile.photo ? (
        <img src={profile.photo} alt={name} />
      ) : (
        initials
      )}
    </div>
  );

  const Empty = ({ icon: Icon, title, description }) => (
    <div className="pw-empty">
      <Icon size={40} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );

  const JobCard = ({ job }) => (
    <article className="pw-job-card">
      <div className="pw-job-top">
        <div className="pw-icon">
          <BriefcaseBusiness size={24} />
        </div>

        <div className="pw-job-title">
          <span>{job.category}</span>
          <h3>{job.title}</h3>
        </div>

        <button
          className={`pw-icon-button ${
            saved.includes(job.id) ? "selected" : ""
          }`}
          aria-label={
            saved.includes(job.id)
              ? "Remove saved job"
              : "Save job"
          }
          onClick={() => toggleSave(job.id)}
        >
          <Bookmark
            size={20}
            fill={
              saved.includes(job.id)
                ? "currentColor"
                : "none"
            }
          />
        </button>
      </div>

      <div className="pw-meta">
        <span>
          <MapPin size={15} />
          {job.location}
        </span>

        <span>
          <Clock3 size={15} />
          {job.date || "Flexible date"}
        </span>
      </div>

      <p>{job.description}</p>

      <div className="pw-tags">
        {job.skills.map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      <div className="pw-job-bottom">
        <div>
          <small>Estimated payment</small>
          <strong>
            {job.budget>0?money(job.budget):"Negotiable"}
          </strong>
        </div>

        <button
          className="pw-secondary"
          onClick={() => openJob(job)}
        >
          View details
        </button>

        <button
          className="pw-primary"
          disabled={hasApplied(job.id)}
          onClick={() => openJob(job)}
        >
          {hasApplied(job.id) ? "Applied" : "Apply now"}
        </button>
      </div>
    </article>
  );

  const AIChat = () => (
    <>
      <div className="pw-chat-messages">
        {chat.map((item, index) => (
          <div key={index} className={`pw-chat ${item.role}`}>
            {item.content}
          </div>
        ))}

        {busy && (
          <div className="pw-chat assistant">
            Thinking...
          </div>
        )}
      </div>

      <div className="pw-tags pw-ai-prompts">
        {[
          "Improve my profile",
          "Suggest new skills",
          "Prepare for an interview",
        ].map((text) => (
          <button
            key={text}
            onClick={() => setQuestion(text)}
          >
            {text}
          </button>
        ))}
      </div>

      <form className="pw-chat-form" onSubmit={sendAI}>
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask SkillLink AI..."
          aria-label="AI question"
          maxLength={2000}
        />

        <button
          className="pw-primary"
          disabled={busy || !question.trim()}
        >
          <Send size={19} />
        </button>
      </form>
    </>
  );

  return (
    <div className="pw-layout">

      {/* FIXED SIDEBAR */}

      <aside className={`pw-sidebar ${mobile ? "open" : ""}`}>
        <div className="pw-brand">
          <div className="pw-brand-icon">
            <Zap size={23} />
          </div>

          <div>
            <strong>SkillLink</strong>
            <small>PROFESSIONAL</small>
          </div>
        </div>

        <p className="pw-nav-label">WORKSPACE</p>

        <nav>
          {NAVIGATION.map(([label, Icon, target]) => (
            <button
              key={target}
              className={page === target ? "active" : ""}
              onClick={() => go(target)}
            >
              <Icon size={19} />
              <span>{label}{target === "messages" && messaging.totalUnreadCount > 0 ? ` (${messaging.totalUnreadCount})` : ""}</span>{target === "notifications" && <NotificationCount/>}
            </button>
          ))}
        </nav>

        <div className="pw-spacer" />
        <button type="button" onClick={logout} disabled={loggingOut} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "12px 14px", border: "1px solid rgba(240, 128, 128, 0.2)", borderRadius: "8px", background: "rgba(240, 128, 128, 0.08)", color: "#f08080", cursor: loggingOut ? "wait" : "pointer", font: "inherit", textAlign: "left", flexShrink: 0 , marginBottom: "8px" }}>
          <LogOut size={17} /><span>{loggingOut ? "Logging out..." : "Logout"}</span>
        </button>

        {/* INDEPENDENT PROFILE CARD */}

        <button
          className="pw-account"
          onClick={() => go("profile")}
        >
          <Avatar />

          <div>
            <strong>{name}</strong>
            <small>
              {profile.profession || "View my profile"}
            </small>
          </div>

          <ChevronRight size={18} />
        </button>

        {/* SEPARATE COPYRIGHT */}

        <footer className="pw-sidebar-footer">
          <p>© {new Date().getFullYear()} SkillLink</p>
          <small>Designed & Developed by</small>
          <strong>Team TheCore</strong>
          <small>All rights reserved.</small>
        </footer>
      </aside>

      {mobile && (
        <button
          className="pw-mobile-overlay"
          onClick={() => setMobile(false)}
          aria-label="Close menu"
        />
      )}

      <main className="pw-main">

        {/* GLOBAL TOP BAR */}

        <header className="pw-topbar">
          <div className="pw-breadcrumb">
            <button
              className="pw-mobile-menu pw-icon-button"
              onClick={() => setMobile(!mobile)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <span>Workspace</span>
            <ChevronRight size={15} />
            <strong>{PAGE_INFO[page][0]}</strong>
          </div>

          <div className="pw-top-actions">
            <button
              className="pw-icon-button"
              aria-label="Global search"
              onClick={() => go("search")}
            >
              <Search size={21} />
            </button>

            <NotificationBell role="professional" />

            <button
              className="pw-top-profile"
              onClick={() => go("profile")}
            >
              <Avatar />
              <strong>{name}</strong>
            </button>

            {topPanel === "notifications" && (
              <div className="pw-notifications">
                <h3>Notifications</h3>
                <p>{bookings.filter(item => item.status === "Pending").length} pending customer bookings.</p>

                <p>
                  You have {applications.length}
                  applications.
                </p>

                <p>
                  {JOBS.filter(j=>saved.includes(j.id)).length} saved opportunities.
                </p>

                <button
                  className="pw-secondary"
                  onClick={() => setTopPanel("")}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="pw-content">
          <button
            className="pw-back"
            onClick={() => go("dashboard")}
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </button>

          {page !== "messages" && <section className="pw-hero">
            <p>SKILLLINK PROFESSIONAL WORKSPACE</p>

            <h1>{PAGE_INFO[page][0]}</h1>

            <span>{PAGE_INFO[page][1]}</span>
          </section>}

          {notice && (
            <div className="pw-notice" role="status">
              <span>{notice}</span>

              <button onClick={() => setNotice("")}>
                <X size={18} />
              </button>
            </div>
          )}

          {/* ==================================
              FIND JOBS
          ================================== */}

          {page === "jobs" && (
            <>
              {jobsApi.error && <p role="alert">{jobsApi.error} <button onClick={jobsApi.refresh}>Retry</button></p>}
              {jobsApi.loading && <p>Loading service requests...</p>}
              <div className="pw-stat-grid">
                {[
                  [
                    BriefcaseBusiness,
                    "Available jobs",
                    JOBS.length,
                  ],
                  [
                    Bookmark,
                    "Saved jobs",
                    JOBS.filter(j=>saved.includes(j.id)).length,
                  ],
                  [
                    ClipboardList,
                    "Applications",
                    applications.length,
                  ],
                ].map(([Icon, label, value]) => (
                  <div className="pw-stat" key={label}>
                    <div className="pw-icon">
                      <Icon size={22} />
                    </div>
                    <p>{label}</p>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <section className="pw-panel">
                <h2>
                  <SlidersHorizontal size={21} />
                  Discover opportunities
                </h2>

                <div className="pw-search-grid">
                  <input
                    placeholder="Search job title or skill"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />

                  <input
                    placeholder="City or location"
                    value={location}
                    onChange={(e) =>
                      setLocation(e.target.value)
                    }
                  />

                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value)
                    }
                  >
                    <option value="All">All categories</option>

                    {[...new Set(JOBS.map((j) => j.category))]
                      .map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                  </select>

                  <select
                    value={jobType}
                    onChange={(e) =>
                      setJobType(e.target.value)
                    }
                  >
                    <option value="All">All job types</option>
                    <option>Service request</option>
                  </select>
                </div>

                <div className="pw-filter-bar">
                  <button
                    className={
                      !savedOnly
                        ? "pw-primary"
                        : "pw-secondary"
                    }
                    onClick={() => setSavedOnly(false)}
                  >
                    All jobs
                  </button>

                  <button
                    className={
                      savedOnly
                        ? "pw-primary"
                        : "pw-secondary"
                    }
                    onClick={() => setSavedOnly(true)}
                  >
                    <Bookmark size={16} />
                    Saved jobs
                  </button>

                  <button
                    className="pw-secondary"
                    onClick={() => {
                      setQuery("");
                      setLocation("");
                      setCategory("All");
                      setJobType("All");
                      setSavedOnly(false);
                      setSort("Recommended");
                    }}
                  >
                    Reset filters
                  </button>

                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option>Recommended</option>
                    <option>Highest payment</option>
                    <option>Lowest payment</option>
                  </select>
                </div>
              </section>

              <div className="pw-section-heading">
                <div>
                  <h2>Explore jobs</h2>
                  <p>
                    {filteredJobs.length} matching service requests
                    found
                  </p>
                </div>
              </div>

              <div className="pw-job-list">
                {filteredJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>

              {!jobsApi.loading && !jobsApi.error && !filteredJobs.length && (
                <Empty
                  icon={Search}
                  title="No matching opportunities"
                  description="Try changing your search or filters."
                />
              )}
            </>
          )}

          {/* ==================================
              APPLICATIONS
          ================================== */}

          {page === "applications" && (
            <>
              {jobsApi.error && <p role="alert">{jobsApi.error} <button onClick={jobsApi.refresh}>Retry</button></p>}
              {jobsApi.loading && <p>Loading service requests...</p>}
              <div className="pw-stat-grid">
                <div className="pw-stat">
                  <p>Total applications</p>
                  <strong>{applications.length}</strong>
                </div>

                <div className="pw-stat">
                  <p>Submitted</p>
                  <strong>{applications.filter(a=>a.status==="Submitted").length}</strong>
                </div>

                <div className="pw-stat">
                  <p>Accepted</p>
                  <strong>{applications.filter(a=>a.status==="Accepted").length}</strong>
                </div>
              </div>

              <section className="pw-panel">
                <h2>Application history</h2>

                {!applications.length ? (
                  <Empty
                    icon={ClipboardList}
                    title="No applications yet"
                    description="Explore jobs and apply for opportunities."
                  />
                ) : (
                  applications.map((item) => (
                    <div
                      className="pw-list-row"
                      key={item.jobId}
                    >
                      <div className="pw-icon">
                        <BriefcaseBusiness size={22} />
                      </div>

                      <div className="pw-grow">
                        <h3>{item.title}</h3>
                        <p>{item.location} · {new Date(item.createdAt).toLocaleDateString("en-IN")}</p>
                        <strong>{money(item.price)}</strong><p>{item.message}</p><p>Availability: {item.availability} · Request: {item.requestStatus}</p>
                      </div>

                      <span className="pw-status">
                        {item.status}
                      </span>

                      <button
                        className="pw-secondary"
                        disabled={jobsApi.busy || item.status!=="Submitted" || item.requestStatus!=="Open"} onClick={() => withdraw(item.id)}
                      >
                        Withdraw
                      </button>
                    </div>
                  ))
                )}

                <button
                  className="pw-primary"
                  onClick={() => go("jobs")}
                >
                  Explore more jobs
                  <ArrowRight size={17} />
                </button>
              </section>
            </>
          )}

          {/* ==================================
              BOOKINGS
          ================================== */}

          {page === "bookings" && (
            <section className="pw-panel">
              <h2>Manage your bookings</h2>

              <div className="pw-filter-bar">
                {["All", "Pending", "Quoted", "Upcoming", "Completed", "Rejected", "Cancelled"]
                  .map((tab) => (
                    <button
                      key={tab === "Quoted" ? "Awaiting approval" : tab}
                      className={
                        bookingTab === tab
                          ? "pw-primary"
                          : "pw-secondary"
                      }
                      onClick={() => setBookingTab(tab)}
                    >
                      {tab === "Quoted" ? "Awaiting approval" : tab}
                    </button>
                  ))}
              </div>

              {bookingsError && <div className="pw-notice" role="alert">{bookingsError} <button className="pw-secondary" onClick={refreshBookings} disabled={bookingBusy}>Retry</button></div>}
              {bookingsLoading ? <p role="status">Loading bookings...</p> : visibleBookings.length ? visibleBookings.map(item => (
                <div className="pw-list-row" key={item.id} style={{ flexWrap: "wrap" }}>
                  <div className="pw-icon"><CalendarDays size={22} /></div>
                  <div className="pw-grow">
                    <h3>{item.service}</h3>
                    <p>{item.customer} · {item.date}</p><small className="sln-booking-time">{bookingActivityTime(item)}</small>
                    <p>{item.location || "Location not provided"}</p>
                    <p style={{ overflowWrap: "anywhere" }}>{item.note}</p>
                    <strong>{formatBookingPrice(item.price ?? item.quotedPrice)}</strong>
                     {item.quotationNote && <p style={{overflowWrap:"anywhere"}}>Quotation: {item.quotationNote}</p>}
                  </div>
                  <span className="pw-status" style={getBookingStatusColor(item.status)}>{item.status === "Quoted" ? "Awaiting customer approval" : item.status}</span>
                  <button className="pw-secondary" disabled={opening || !item.customerId} onClick={() => openCustomerChat(item.customerId)}><MessageCircle size={17}/> Message</button>
                  {item.status === "Pending" && <>
                    <button className="pw-primary" disabled={bookingBusy} onClick={() => openQuote({...item, title: item.service, description: item.note})}>Send quotation</button>
                    <button className="pw-secondary" disabled={bookingBusy} onClick={() => handleBooking(item.id, "Rejected")}>Reject</button>
                  </>}
                  {item.status === "Quoted" && <button className="pw-secondary" disabled={bookingBusy} onClick={() => handleBooking(item.id, "Cancelled")}>Cancel quotation</button>}
                   {item.status === "Accepted" && <>
                    <button className="pw-primary" disabled={bookingBusy} onClick={() => handleBooking(item.id, "Completed")}>Complete</button>
                    <button className="pw-secondary" disabled={bookingBusy} onClick={() => handleBooking(item.id, "Cancelled")}>Cancel</button>
                  </>}
                </div>
              )) : <Empty icon={CalendarDays} title={`No ${bookingTab.toLowerCase()} bookings`} description="Customer bookings will appear here when available." />}
              <button className="pw-secondary" disabled={bookingBusy} onClick={refreshBookings}>Refresh bookings</button>
            </section>
          )}

          {/* ==================================
              MESSAGES
          ================================== */}

          {page === "notifications" && <NotificationCenter role="professional"/>}
          {page === "messages" && <PremiumMessenger messaging={messaging} userId={user.id} chatId={chatId} role="professional"
            onSelect={id => navigate(id ? `/professional/messages?conversation=${encodeURIComponent(id)}` : "/professional/messages")}
            onBrowse={() => go("bookings")} onBookings={() => go("bookings")}
            people={[...new Map(bookings.filter(b=>b.customerId).map(b=>[b.customerId,{id:b.customerId,name:b.customer}])).values()]}
            onOpen={openCustomerChat} opening={opening}/>}

          {/* ==================================
              EARNINGS
          ================================== */}

          {page === "earnings" && <ProfessionalEarnings bookings={bookings} bookingsLoading={bookingsLoading} bookingsError={bookingsError} refreshBookings={refreshBookings} />}

          {/* ==================================
              REVIEWS
          ================================== */}

          {page === "reviews" && <ProfessionalReviews userId={user.id} />}

          {/* ==================================
              SKILLLINK AI
          ================================== */}

          {page === "ai" && (
            <section className="pw-panel">
              <h2>
                <Bot size={25} />
                Your professional AI assistant
              </h2>

              <p>
                Career guidance, profile improvement,
                interview preparation and skill development.
              </p>

              <SkillLinkAI role="professional" />
            </section>
          )}

          {/* ==================================
              SETTINGS
          ================================== */}

          {page === "settings" && <ProfessionalSettings user={user} logout={logout} />}
          {page === "support" && <ProfessionalSupport />}

          {/* ==================================
              GLOBAL SEARCH
          ================================== */}

          {page === "search" && (
            <>
              <section className="pw-panel">
                <h2>Search your workspace</h2>

                <div className="pw-global-search">
                  <Search size={23} />

                  <input
                    autoFocus
                    placeholder="Search jobs, messages, earnings, profile..."
                    value={globalQuery}
                    onChange={(e) =>
                      setGlobalQuery(e.target.value)
                    }
                  />
                </div>
              </section>

              <section className="pw-panel">
                <h2>Workspace features</h2>

                {[
                  ...NAVIGATION,
                  ["My profile", UserRound, "profile"],
                ]
                  .filter(([label]) =>
                    label.toLowerCase().includes(
                      globalQuery.toLowerCase()
                    )
                  )
                  .map(([label, Icon, target]) => (
                    <button
                      className="pw-search-result"
                      key={target}
                      onClick={() => go(target)}
                    >
                      <Icon size={21} />
                      <strong>{label}</strong>
                      <ChevronRight size={19} />
                    </button>
                  ))}
              </section>

              <h2>Matching opportunities</h2>

              <div className="pw-job-list">
                {JOBS.filter((job) =>
                  `${job.title} ${job.category} ${job.location} ${job.skills.join(" ")}`
                    .toLowerCase()
                    .includes(globalQuery.toLowerCase())
                ).map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
            </>
          )}

          {/* COMMON GROWTH BANNER */}

          <section className="pw-growth-banner">
            <div className="pw-icon">
              <ShieldCheck size={27} />
            </div>

            <div className="pw-grow">
              <h2>Build your professional future.</h2>

              <p>
                Keep your profile updated and discover new
                opportunities every day.
              </p>
            </div>

            <button
              className="pw-primary"
              onClick={() => go("profile")}
            >
              Update profile
              <ChevronRight size={18} />
            </button>
          </section>

          <footer className="pw-footer">
            <h2>Skill<span>Link</span></h2>

            <p>
              Connecting Skills. Creating Opportunities.
            </p>

            <hr />

            <small>
              © {new Date().getFullYear()} SkillLink ·
              Team TheCore
            </small>

            <small>All rights reserved.</small>
          </footer>
        </div>
      </main>

      {quoteJob && (
        <div style={{position:"fixed",inset:0,zIndex:9999,background:"rgba(0,0,0,.65)",display:"grid",placeItems:"center",padding:16}}>
          <section role="dialog" aria-modal="true" aria-labelledby="pw-quote-title" className="pw-modal" style={{width:"100%",maxWidth:480,maxHeight:"90vh",overflowY:"auto",background:"#fff",color:"#17251e",boxShadow:"0 24px 80px rgba(0,0,0,.3)"}}>
            <div className="pw-modal-header"><div><p className="pw-muted">SERVICE PRICING</p><h2 id="pw-quote-title">Send quotation</h2></div><button type="button" className="pw-icon-button" aria-label="Close quotation" disabled={bookingBusy} onClick={() => setQuoteJob(null)}><X size={22}/></button></div>
            <p><strong>{quoteJob.customer} · {quoteJob.title}</strong></p><p>{quoteJob.date} · {quoteJob.location}</p><p style={{overflowWrap:"anywhere"}}>{quoteJob.description}</p>
            <form onSubmit={submitQuote} style={{display:"grid",gap:14,marginTop:18}}>
              <label style={{display:"grid",gap:6}}>Service price (₹)<input autoFocus required type="number" min="1" max="10000000" step="1" value={quotePrice} onChange={e=>setQuotePrice(e.target.value)} disabled={bookingBusy} style={{padding:12,border:"1px solid #b8c4bc",borderRadius:8,width:"100%",boxSizing:"border-box"}} placeholder="Enter amount"/></label>
              <label style={{display:"grid",gap:6}}>Quotation description (optional)<textarea rows={4} maxLength={2000} value={quoteNote} onChange={e=>setQuoteNote(e.target.value)} disabled={bookingBusy} style={{padding:12,border:"1px solid #b8c4bc",borderRadius:8,width:"100%",boxSizing:"border-box",resize:"vertical"}} placeholder="Explain service charges and materials"/></label>
              <small>Customer approval is required. No payment is collected.</small>
              {quoteError && <p role="alert" style={{color:"#b91c1c"}}>{quoteError}</p>}
              <div className="pw-filter-bar"><button type="button" className="pw-secondary" disabled={bookingBusy} onClick={()=>setQuoteJob(null)}>Cancel</button><button type="submit" className="pw-primary" disabled={bookingBusy || !quotePrice}><IndianRupee size={16}/>{bookingBusy ? "Sending..." : "Send quotation"}</button></div>
            </form>
          </section>
        </div>
      )}

      {/* JOB DETAILS MODAL */}

      {selectedJob && (
        <div
          className="pw-overlay"
          onClick={() => setSelectedJob(null)}
        >
          <section
            className="pw-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Job details"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pw-modal-header">
              <h2>Opportunity details</h2>

              <button
                className="pw-icon-button"
                onClick={() => setSelectedJob(null)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="pw-icon">
              <BriefcaseBusiness size={26} />
            </div>

            <h2>{selectedJob.title}</h2>

            <div className="pw-meta">
              <span>
                <MapPin size={16} />
                {selectedJob.location}
              </span>

              <span>
                <Clock3 size={16} />
                {selectedJob.date || "Flexible date"}
              </span>
            </div>

            <h3>Job description</h3>
            <p>{selectedJob.description}</p>

            <h3>Required skills</h3>

            <div className="pw-tags">
              {selectedJob.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>

            <h3>Estimated payment</h3>

            <strong className="pw-payment">
              {selectedJob.budget>0?money(selectedJob.budget):"Negotiable"}
            </strong>

            <p className="pw-muted">
              Your application is stored securely. Customer review will be enabled in the next stage.
            </p>

            {!hasApplied(selectedJob.id) && <div style={{display:"grid",gap:10,margin:"14px 0"}}>
              <label>Proposed price (₹)<input type="number" min="1" max="10000000" step="1" value={applicationPrice} onChange={e=>setApplicationPrice(e.target.value)} /></label>
              <label>Availability<input maxLength={200} value={applicationAvailability} onChange={e=>setApplicationAvailability(e.target.value)} placeholder="Available date and time" /></label>
              <label>Application message<textarea rows={3} maxLength={2000} value={applicationMessage} onChange={e=>setApplicationMessage(e.target.value)} /></label>
              {applicationError && <p role="alert">{applicationError}</p>}
            </div>}
            <button
              className="pw-primary pw-full"
              disabled={hasApplied(selectedJob.id)||jobsApi.busy||!applicationPrice||!applicationAvailability.trim()||!applicationMessage.trim()}
              onClick={() => apply(selectedJob)}
            >
              <Check size={19} />
              {hasApplied(selectedJob.id)
                ? "Already applied"
                : "Confirm application"}
            </button>
          </section>
        </div>
      )}

      {/* FLOATING AI ASSISTANT */}

      <button
        className="pw-ai-fab"
        aria-label="Toggle AI assistant"
        onClick={() => setAiOpen(!aiOpen)}
      >
        {aiOpen ? <X size={26} /> : <Bot size={28} />}
      </button>

      {aiOpen && (
        <section className="pw-ai-popup">
          <header>
            <Bot size={27} />

            <div className="pw-grow">
              <strong>SkillLink AI</strong>
              <small>Professional assistant</small>
            </div>

            <button onClick={() => setAiOpen(false)}>
              <X size={21} />
            </button>
          </header>

          <SkillLinkAI role="professional" compact />
        </section>
      )}
    </div>
  );
}