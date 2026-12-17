import { useSession } from "../auth/SessionContext";
import SkillLinkAI from "../../components/common/SkillLinkAI";
import CustomerReviewSection from "./CustomerReviewSection";
import BookingPayment from "../../components/common/BookingPayment";
import { useRequests } from "../auth/useRequests";
import NotificationCenter, {NotificationCount} from "../../components/common/NotificationCenter";
import NotificationBell from "../../components/common/NotificationBell";
import { useBookings, bookingActivityTime, formatBookingPrice, getBookingStatusColor } from "../auth/useBookings";
import { useMessages, formatMessageTime, createConversation } from "../auth/useMessages";
import { useProfessionals } from "./useProfessionals";

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock3,
  Construction,
  Hammer,
  Heart,
  Headphones,
  Home,
  IndianRupee,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  UserRound,
  Wallet,
  Wrench,
  X,
  Zap,
  Refrigerator,
  PaintRoller,
  Snowflake,
  LayoutDashboard,
  Compass,
  Gift,
  Check,
  LogOut,
  CircleHelp,
} from "lucide-react";

import { authRequest } from "../auth/authApi";
import "./CustomerDashboard.css";
import "./DashboardRequestSummary.css";
import "../../components/common/StaticSidebar.css";

/* =========================================
   LOCAL STORAGE
========================================= */

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

/* =========================================
   SERVICE CATEGORIES
========================================= */

const services = [
  {
    name: "Electrician",
    icon: Zap,
    color: "amber",
    description: "Wiring & electrical repairs",
  },
  {
    name: "Plumber",
    icon: Wrench,
    color: "blue",
    description: "Pipes, taps & water systems",
  },
  {
    name: "Carpenter",
    icon: Hammer,
    color: "orange",
    description: "Furniture & woodwork",
  },
  {
    name: "Painting",
    icon: PaintRoller,
    color: "purple",
    description: "Interior & exterior painting",
  },
  {
    name: "Mechanic",
    icon: Settings,
    color: "red",
    description: "Vehicle maintenance",
  },
  {
    name: "AC Repair",
    icon: Snowflake,
    color: "blue",
    description: "Cooling & AC servicing",
  },
  {
    name: "Cleaning",
    icon: Sparkles,
    color: "teal",
    description: "Home & deep cleaning",
  },
  {
    name: "Mason",
    icon: Construction,
    color: "orange",
    description: "Construction & repairs",
  },
  {
    name: "Gardener",
    icon: Sprout,
    color: "green",
    description: "Garden maintenance",
  },
  {
    name: "Appliance Repair",
    icon: Refrigerator,
    color: "purple",
    description: "Home appliance servicing",
  },
];

/* =========================================
   DEMO PROFESSIONALS
========================================= */



const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Explore services", icon: Compass },
  { name: "My requests", icon: ClipboardList },
  { name: "My bookings", icon: CalendarDays },
  { name: "Messages", icon: MessageCircle },
  { name: "Notifications", icon: Bell },
  { name: "Saved professionals", icon: Heart },
  { name: "Payments", icon: Wallet },
];

const accountNavigation = [
  { name: "SkillLink AI", icon: Bot },
  { name: "Settings", icon: Settings },
  { name: "Help & support", icon: Headphones },
];

const initialNotifications = [
  {
    id: 1,
    title: "Welcome to SkillLink!",
    description: "Your personal service dashboard is ready.",
    time: "Just now",
  },
  {
    id: 2,
    title: "Complete your profile",
    description: "Add your details for easier service requests.",
    time: "Today",
  },
];

const emptyRequest = {
  title: "",
  category: "",
  description: "",
  location: "",
  date: "",
  budget: "",
};

/* =========================================
   MAIN COMPONENT
========================================= */

export default function CustomerDashboard() {
  const { user } = useSession();
  return <CustomerDashboardContent key={user.id} user={user} />;
}

function CustomerDashboardContent({ user }) {
  const messaging = useMessages(user.id);
  const [openingChat, setOpeningChat] = useState(false);
  const chatLock = useRef(false);
  async function openChat(participantId) {
    if (!participantId || chatLock.current) return;
    chatLock.current = true;
    setOpeningChat(true);
    try {
      const { conversation } = await createConversation(participantId);
      if (conversation) navigate(`/customer/messages?conversation=${encodeURIComponent(conversation.id)}`);
      else setToast("Unable to open conversation. Please try again.");
    } catch (error) { setToast(error.message || "Unable to open conversation."); } finally { chatLock.current = false; setOpeningChat(false); }
  }
  const { professionals, loading: discoveryLoading, error: discoveryError } = useProfessionals();
  const navigate = useNavigate();
  const profile = { ...user, photo: user.profilePhoto || "", location: user.location || [user.city, user.district, user.state].filter(Boolean).join(", ") || user.address || "" };
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authRequest("/logout", {});
      navigate("/login", { replace: true });
    } catch (error) {
      setToast(error.message || "Logout failed. Please try again.");
    } finally { setLoggingOut(false); }
  }


  const [activeNav, setActiveNav] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [topPanel, setTopPanel] = useState("");

  const [search, setSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("recommended");
  const [minimumRating, setMinimumRating] = useState(0);
  const [savedOnly, setSavedOnly] = useState(false);

  const [saved, setSaved] = useState(() =>
    readStorage(`skilllinkCustomerSaved:${user.id}`, [])
  );

  const { requests, loading: requestLoading, error: requestError, busy: requestBusy, create: createRequest, cancel: cancelServiceRequest, refresh: refreshRequests } = useRequests();

  const { bookings, loading: bookingLoading, error: bookingError, busy: bookingBusy, addBooking: sendBooking, changeStatus: changeBooking , respondQuotation } = useBookings();

  const [notifications, setNotifications] =
    useState(initialNotifications);

  const [unread, setUnread] = useState(true);
  const [toast, setToast] = useState("");
  const [modal, setModal] = useState("");
  const [selectedProfessional, setSelectedProfessional] =
    useState(null);

  const [request, setRequest] = useState({
    ...emptyRequest,
    location: profile.location || "",
  });

  const [bookingDate, setBookingDate] = useState("");
  const [bookingNote, setBookingNote] = useState("");

  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [aiMessages, setAiMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm SkillLink AI, your personal service assistant. Tell me what you need help with, and I'll help you find the right professional.",
    },
  ]);

  const aiEndRef = useRef(null);

  const customerName = profile.name || "Customer";

  const initials = customerName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  const today = new Date();
  const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const hour = today.getHours();

  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 17
      ? "Good afternoon"
      : "Good evening";

  const profileCompletion = Math.round(
    [
      profile.name,
      profile.email,
      profile.phone,
      profile.location,
      profile.photo,
    ].filter(Boolean).length / 5 * 100
  );

  /* =========================================
     EFFECTS
  ========================================= */

  useEffect(() => {
    try {
      localStorage.setItem(
        `skilllinkCustomerSaved:${user.id}`,
        JSON.stringify(saved)
      );
    } catch {
      setToast("Unable to save favourites.");
    }
  }, [saved]);

  useEffect(() => {
    const refresh = () => { if (!document.hidden) refreshRequests(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    const timer = setInterval(refresh, 15000);
    return () => { window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); clearInterval(timer); };
  }, [refreshRequests]);



  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 3500);

    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (aiOpen) {
      aiEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [aiMessages, aiLoading, aiOpen]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setModal("");
        setTopPanel("");
        setMobileOpen(false);
        setAiOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () =>
      window.removeEventListener("keydown", handleEscape);
  }, []);

  /* =========================================
     NAVIGATION
  ========================================= */

  function scrollToSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function openProfile() {
    navigate("/customer/profile");
  }

  function selectMenu(name) {
    const routes = {
      "Overview": "dashboard",
      "Explore services": "services",
      "My requests": "requests",
      "My bookings": "bookings",
      "Messages": "messages",
      "Notifications": "notifications",
      "Saved professionals": "saved",
      "Payments": "payments",
      "SkillLink AI": "ai",
      "Settings": "settings",
      "Help & support": "support",
      "My profile": "profile",
    };
    if (!routes[name]) return;
    setActiveNav(name);
    setMobileOpen(false);
    setTopPanel("");
    setModal("");
    if (name === "Overview") {
      setSavedOnly(false);
      setCategory("All");
      setSearch("");
    }
    navigate(`/customer/${routes[name]}`);
    window.scrollTo(0, 0);
  }

  function addNotification(title, description) {
    setNotifications((previous) => [
      {
        id: Date.now(),
        title,
        description,
        time: "Just now",
      },
      ...previous,
    ]);

    setUnread(true);
  }

  function toggleSaved(id) {
    const exists = saved.includes(id);

    setSaved((previous) =>
      exists
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );

    setToast(
      exists
        ? "Professional removed from favourites."
        : "Professional saved to favourites."
    );
  }

  function chooseCategory(name) {
    setCategory(name);
    setSearch("");
    setSavedOnly(false);
    scrollToSection("cd-professionals");
  }

  function openRequest(selectedCategory = "") {
    setRequest({
      ...emptyRequest,
      category: selectedCategory,
      location: profile.location || "",
    });

    setModal("request");
  }

  /* =========================================
     SERVICE REQUESTS
  ========================================= */

  async function submitRequest(event) {
    event.preventDefault();
    if (requestBusy) return;
    const budget = Number(request.budget);
    if (!request.title.trim() || !request.category || !request.description.trim() || !request.location.trim() || !request.date || request.date < localToday || !Number.isSafeInteger(budget) || budget < 1 || budget > 10000000) {
      setToast("Please enter valid service request details.");
      return;
    }
    try {
      await createRequest({ ...request, budget });
      setModal("");
      setToast("Service request posted successfully.");
      scrollToSection("cd-requests");
    } catch (error) { setToast(error.message); }
  }

  async function cancelRequest(id) {
    if (requestBusy || !window.confirm("Cancel this service request?")) return;
    try { await cancelServiceRequest(id); setToast("Service request cancelled."); }
    catch (error) { setToast(error.message); }
  }

  /* =========================================
     BOOKINGS
  ========================================= */

  function viewProfessional(professional) {
    setSelectedProfessional(professional);
    setModal("professional");
  }

  function openBooking(professional) {
    setSelectedProfessional(professional);
    setBookingDate("");
    setBookingNote("");
    setModal("booking");
  }

  async function submitBooking(event) {
    event.preventDefault();
    if (bookingBusy) return;
    if (!selectedProfessional || !bookingDate || bookingDate < localToday || !bookingNote.trim()) return setToast("Enter a date and service details.");
    try { await sendBooking({professionalId: selectedProfessional.id, date: bookingDate, note: bookingNote}); setModal(""); setToast("Booking sent successfully."); scrollToSection("cd-bookings"); } catch(error) { setToast(error.message); }
  }

  async function decideQuotation(item, decision) {
    if (bookingBusy || item.status !== "Quoted") return;
    const amount = item.quotedPrice ?? item.price;
    if (decision === "approve" && (!Number.isSafeInteger(amount) || amount < 1)) {
      setToast("Invalid quotation amount. Please refresh.");
      return;
    }
    if (!window.confirm(decision === "approve"
      ? `Approve quotation of ${formatBookingPrice(amount)}? No payment will be collected now.`
      : "Reject this quotation and close the booking?")) return;
    try {
      await respondQuotation(item.id, decision);
      setToast(decision === "approve" ? "Quotation approved. Booking confirmed." : "Quotation rejected.");
    } catch (error) { setToast(error.message || "Unable to respond to quotation."); }
  }

  async function cancelBooking(id) {
    if (bookingBusy || !window.confirm("Cancel this booking?")) return;
    try { await changeBooking(id,"Cancelled"); setToast("Booking cancelled."); } catch(error) { setToast(error.message); }
  }

  /* =========================================
     SKILLLINK AI
  ========================================= */

  function getLocalAIReply(text) {
    const lower = text.toLowerCase();

    if (/electric|wiring|switch|socket|spark/.test(lower)) {
      return "An electrician is the right professional for electrical repairs. If you notice sparks, exposed live wires or burning smells, keep away and contact a qualified electrician urgently.";
    }

    if (/plumb|tap|leak|pipe|drain/.test(lower)) {
      return "I recommend a plumber. Describe the leaking tap, blocked drain or pipe problem in your service request so a professional can understand the work.";
    }

    if (/\bac\b|cooling|air condition/.test(lower)) {
      return "An AC service technician can help. Mention whether your AC is not cooling, leaking water or making unusual noises.";
    }

    if (/wood|furniture|carpent|door/.test(lower)) {
      return "A carpenter would be suitable for furniture repairs, shelves, doors and other woodwork.";
    }

    if (/paint|wall colour/.test(lower)) {
      return "A painting professional can help. Include the approximate room size and whether you need interior or exterior painting.";
    }

    if (/clean|dust/.test(lower)) {
      return "Choose a cleaning professional. You can request regular cleaning, deep cleaning or specific room cleaning.";
    }

    if (/price|cost|budget|charge/.test(lower)) {
      return "Service charges depend on the work, materials, location and professional. Compare quotations before confirming a booking. Prices are not yet listed.";
    }

    if (/book|request/.test(lower)) {
      return "You can create a service request using the Post a request button or select a professional and create a booking request.";
    }

    return "Tell me more about the problem, your preferred service and location. I can help you identify the right service category and prepare your request.";
  }

  async function sendAI(value = aiInput) {
    const text = value.trim();

    if (!text || aiLoading) return;

    const nextMessages = [
      ...aiMessages,
      { role: "user", content: text },
    ];

    setAiMessages(nextMessages);
    setAiInput("");
    setAiLoading(true);

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      15000
    );

    try {
      const response = await fetch(
        "/api/skilllink-ai/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messages: nextMessages,
          }),
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        throw new Error("AI service unavailable");
      }

      const data = await response.json();

      const reply =
        data?.message?.content || data?.reply;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Empty AI response");
      }

      setAiMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: reply,
        },
      ]);
    } catch {
      setAiMessages([
        ...nextMessages,
        {
          role: "assistant",
          content:
            getLocalAIReply(text) +
            "\n\n(Local assistant response)",
        },
      ]);
    } finally {
      clearTimeout(timeout);
      setAiLoading(false);
    }
  }

  /* =========================================
     SEARCH & FILTERS
  ========================================= */

  const filteredProfessionals = professionals
    .filter((professional) => {
      const matchesSearch = [
        professional.name,
        professional.profession,
        professional.category, professional.distance, ...professional.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        category === "All" ||
        professional.category === category;

      const matchesSaved =
        !savedOnly || saved.includes(professional.id);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesSaved && (!minimumRating || (professional.reviews > 0 && professional.rating >= minimumRating))
      );
    })
    .sort((a, b) => {
      if (sort === "price-low") {
        return a.price - b.price;
      }

      if (sort === "rating") {
        return b.rating - a.rating;
      }

      return a.name.localeCompare(b.name);
    });

  const globalResults = [
    ...navigation.map((item) => ({
      name: item.name,
      type: "Navigation",
      action: () => selectMenu(item.name),
    })),
    {
      name: "My profile",
      type: "Account",
      action: openProfile,
    },
    ...services.map((service) => ({
      name: service.name,
      type: "Service",
      action: () => chooseCategory(service.name),
    })),
    ...professionals.map((professional) => ({
      name: professional.name,
      type: professional.category,
      action: () => viewProfessional(professional),
    })),
  ]
    .filter((item) =>
      `${item.name} ${item.type}`
        .toLowerCase()
        .includes(globalSearch.toLowerCase())
    )
    .slice(0, 8);

  const activeRequests = requests.filter(
    (item) => !["Cancelled", "Rejected", "Completed"].includes(item.status)
  ).length;

  const activeBookings = bookings.filter(
    (item) => !["Cancelled", "Rejected", "Completed"].includes(item.status)
  ).length;

  const statistics = [
    {
      title: "Total bookings",
      value: bookings.length,
      subtitle: "Your service history",
      icon: CalendarDays,
      color: "teal",
    },
    {
      title: "Active requests",
      value: activeRequests,
      subtitle: "Service requests",
      icon: ClipboardList,
      color: "blue",
    },
    {
      title: "Saved professionals",
      value: saved.length,
      subtitle: "Your favourites",
      icon: Heart,
      color: "purple",
    },
    {
      title: "Upcoming bookings",
      value: bookings.filter(
        (item) =>
          !["Cancelled", "Rejected", "Completed"].includes(item.status) &&
          item.date >= localToday
      ).length,
      subtitle: "Pending service plans",
      icon: Clock3,
      color: "orange",
    },
  ];

  const activities = [
    ...requests.map((item) => ({
      id: `request-${item.id}`,
      timestamp: Date.parse(item.createdAt),
      title: item.title,
      description: "Service request · " + item.status,
      icon: ClipboardList,
    })),
    ...bookings.map((item) => ({
      id: `booking-${item.id}`,
      timestamp: Date.parse(item.createdAt),
      title: item.service,
      description: item.professional + " · " + item.status,
      icon: CalendarDays,
    })),
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  /* =========================================
     DASHBOARD JSX
  ========================================= */

  return (
    <div className="customer-dashboard">

      {/* MOBILE OVERLAY */}

      {mobileOpen && (
        <div
          className="cd-mobile-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`cd-sidebar ${
          mobileOpen ? "cd-sidebar-open" : ""
        }`}
      >
        <Link to="/" className="cd-brand">
          <span className="cd-brand-icon">
            <Wrench size={23} />
          </span>

          <span className="cd-brand-text">
            skill<span>link</span>
            <sup>®</sup>
            <small>CUSTOMER WORKSPACE</small>
          </span>
        </Link>

        <div className="cd-sidebar-scroll">
          <div className="cd-sidebar-label">
            WORKSPACE
          </div>

          <nav className="cd-navigation">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`cd-nav-item ${
                    activeNav === item.name
                      ? "active"
                      : ""
                  }`}
                  onClick={() => selectMenu(item.name)}
                >
                  <Icon size={19} />

                  <span>{item.name}</span>

                  {item.name === "Notifications" && <NotificationCount/>}{item.name === "Messages" && messaging.totalUnreadCount > 0 && <small>{messaging.totalUnreadCount}</small>}
                  {item.name === "My bookings" && bookings.some(b => b.status === "Quoted") && <small>{bookings.filter(b => b.status === "Quoted").length}</small>}
                  {item.name === "My requests" &&
                    activeRequests > 0 && (
                      <small>{activeRequests}</small>
                    )}
                </button>
              );
            })}
          </nav>

          <div className="cd-sidebar-label">
            ACCOUNT & SUPPORT
          </div>

          <nav className="cd-navigation">
            {accountNavigation.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`cd-nav-item ${
                    activeNav === item.name
                      ? "active"
                      : ""
                  }`}
                  onClick={() => selectMenu(item.name)}
                >
                  <Icon size={19} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>

          <div className="cd-sidebar-help">
            <div className="cd-sidebar-help-icon">
              <Headphones size={20} />
            </div>

            <strong>Need assistance?</strong>

            <p>
              We're here to help with your service journey.
            </p>

            <button onClick={() => navigate("/customer/support")}>
              Get support
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="cd-sidebar-bottom">

          <button type="button" className="cd-back-website" onClick={logout} disabled={loggingOut} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "12px 14px", border: "1px solid rgba(240, 128, 128, 0.2)", borderRadius: "8px", background: "rgba(240, 128, 128, 0.08)", color: "#f08080", cursor: loggingOut ? "wait" : "pointer", font: "inherit", textAlign: "left", flexShrink: 0 }}>
            <LogOut size={17} />
            {loggingOut ? "Logging out..." : "Logout"}
          </button>

          {/* INDEPENDENT PROFILE CARD */}

          <button
            className="cd-account-card"
            onClick={openProfile}
          >
            <span className="cd-account-avatar">
              {profile.photo ? (
                <img
                  src={profile.photo}
                  alt="Customer profile"
                />
              ) : (
                initials
              )}
            </span>

            <span className="cd-account-details">
              <strong>{customerName}</strong>
              <small>Customer account</small>
            </span>

            <ChevronRight size={17} />
          </button>

          {/* SEPARATE COPYRIGHT */}

          <div className="cd-sidebar-copyright">
            <strong>© 2026 SkillLink</strong>
            <span>Designed & Developed by</span>
            <b>Team TheCore</b>
            <small>All rights reserved.</small>
          </div>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}

      <main className="cd-main">{bookingError && <p role="alert">{bookingError}</p>}

        {/* TOPBAR */}

        <header className="cd-topbar">
          <div className="cd-topbar-left">
            <button
              className="cd-mobile-menu"
              aria-label="Open menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={23} />
            </button>

            <div className="cd-breadcrumb">
              <span>Customer workspace</span>

              <strong>
                Dashboard
                <ChevronRight size={14} />
                {activeNav}
              </strong>
            </div>
          </div>

          <div className="cd-top-actions">

            <button
              className="cd-location-button"
              onClick={openProfile}
            >
              <MapPin size={19} />

              <span>
                <small>YOUR LOCATION</small>
                <strong>
                  {profile.location || "Set location"}
                </strong>
              </span>

              <ChevronDown size={14} />
            </button>

            {/* GLOBAL SEARCH */}

            <button
              className="cd-icon-button"
              aria-label="Search SkillLink"
              onClick={() => navigate("/customer/search")}
            >
              <Search size={21} />
            </button>

            {/* NOTIFICATIONS */}

            <NotificationBell role="customer" />

            {/* TOP PROFILE */}

            <button
              className="cd-top-profile"
              onClick={openProfile}
            >
              <span className="cd-top-avatar">
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt="Profile"
                  />
                ) : (
                  initials
                )}
              </span>

              <span className="cd-top-profile-name">
                <strong>{customerName}</strong>
                <small>My account</small>
              </span>

              <ChevronDown size={15} />
            </button>

            {/* SEARCH POPUP */}

            {topPanel === "search" && (
              <div className="cd-top-popup cd-search-popup">
                <div className="cd-popup-heading">
                  <strong>Search SkillLink</strong>

                  <button
                    aria-label="Close search"
                    onClick={() => setTopPanel("")}
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="cd-global-search">
                  <Search size={18} />

                  <input
                    autoFocus
                    placeholder="Search pages, services, people..."
                    value={globalSearch}
                    onChange={(event) =>
                      setGlobalSearch(event.target.value)
                    }
                  />
                </div>

                <div className="cd-search-results">
                  {globalResults.map((item, index) => (
                    <button
                      key={`${item.name}-${index}`}
                      onClick={() => {
                        setTopPanel("");
                        item.action();
                      }}
                    >
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.type}</small>
                      </span>

                      <ChevronRight size={16} />
                    </button>
                  ))}

                  {!globalResults.length && (
                    <p>No matching results.</p>
                  )}
                </div>
              </div>
            )}

            {/* NOTIFICATION POPUP */}

            {topPanel === "notifications" && (
              <div className="cd-top-popup">
                <div className="cd-popup-heading">
                  <strong>Notifications</strong>

                  <button
                    aria-label="Close notifications"
                    onClick={() => setTopPanel("")}
                  >
                    <X size={18} />
                  </button>
                </div>

                {notifications.map((item) => (
                  <div
                    className="cd-notification"
                    key={item.id}
                  >
                    <span className="cd-soft-icon teal">
                      <Bell size={17} />
                    </span>

                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.description}</p>
                      <small>{item.time}</small>
                    </div>
                  </div>
                ))}

                <button
                  className="cd-popup-footer"
                  onClick={() => {
                    setUnread(false);
                    setTopPanel("");
                  }}
                >
                  Mark all as read
                  <Check size={16} />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* DASHBOARD CONTENT */}

        <div className="cd-content">

          {/* PAGE HEADING */}

          <div className="cd-page-heading">
            <div>
              <span className="cd-eyebrow">
                YOUR PERSONAL WORKSPACE
              </span>

              <h1>Customer dashboard</h1>

              <p>
                Discover skilled professionals and manage
                all your service needs.
              </p>
            </div>

            <div className="cd-date">
              <CalendarDays size={18} />

              {today.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>
          </div>

          {/* PREMIUM WELCOME BANNER */}

          <section className="cd-welcome">
            <div className="cd-welcome-content">
              <span className="cd-welcome-label">
                <span />
                YOUR SERVICE JOURNEY STARTS HERE
              </span>

              <h2>
                {greeting},{" "}
                <em>{customerName.split(" ")[0]}!</em>
              </h2>

              <p>
                From everyday repairs to major home
                improvements, find the right skill for
                every task.
              </p>

              <div className="cd-welcome-actions">
                <button
                  className="cd-white-button"
                  onClick={() => openRequest()}
                >
                  <Plus size={19} />
                  Post a service request
                </button>

                <button
                  className="cd-outline-white"
                  onClick={() =>
                    selectMenu("Explore services")
                  }
                >
                  Explore services
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>

            <div className="cd-welcome-art">
              <div className="cd-art-ring ring-one" />
              <div className="cd-art-ring ring-two" />

              <div className="cd-art-main">
                <Home size={65} strokeWidth={1.5} />
              </div>

              <div className="cd-art-small art-one">
                <Wrench size={25} />
              </div>

              <div className="cd-art-small art-two">
                <ShieldCheck size={25} />
              </div>

              <div className="cd-art-small art-three">
                <Zap size={23} />
              </div>
            </div>
          </section>

          {/* STATISTICS */}

          <section className="cd-stats-grid">
            {statistics.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  className="cd-stat-card"
                  key={item.title}
                >
                  <div className="cd-stat-top">
                    <span
                      className={`cd-soft-icon ${item.color}`}
                    >
                      <Icon size={22} />
                    </span>

                    <ArrowUpRight
                      size={17}
                      className="cd-muted"
                    />
                  </div>

                  <span className="cd-stat-label">
                    {item.title}
                  </span>

                  <strong className="cd-stat-value">
                    {item.value}
                  </strong>

                  <small>{item.subtitle}</small>
                </article>
              );
            })}
          </section>

          {/* QUICK ACTIONS */}

          <section className="cd-section">
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  YOUR SHORTCUTS
                </span>

                <h2>Quick actions</h2>
              </div>
            </div>

            <div className="cd-quick-grid">
              {[
                {
                  title: "Post a request",
                  text: "Describe your service needs",
                  icon: ClipboardList,
                  action: () => openRequest(),
                },
                {
                  title: "Find professionals",
                  text: "Discover skilled people",
                  icon: Search,
                  action: () =>
                    selectMenu("Explore services"),
                },
                {
                  title: "Manage bookings",
                  text: "View your service plans",
                  icon: CalendarDays,
                  action: () =>
                    selectMenu("My bookings"),
                },
                {
                  title: "Ask SkillLink AI",
                  text: "Get personalized guidance",
                  icon: Bot,
                  action: () => setAiOpen(true),
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    className="cd-quick-card"
                    key={item.title}
                    onClick={item.action}
                  >
                    <span className="cd-soft-icon teal">
                      <Icon size={23} />
                    </span>

                    <span className="cd-quick-copy">
                      <strong>{item.title}</strong>
                      <small>{item.text}</small>
                    </span>

                    <ChevronRight size={17} />
                  </button>
                );
              })}
            </div>
          </section>

          {/* SERVICE DISCOVERY */}

          <section
            className="cd-section"
            id="cd-services"
          >
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  EXPLORE SERVICES
                </span>

                <h2>What do you need done?</h2>

                <p>
                  Choose from a wide range of service
                  categories.
                </p>
              </div>

              <button
                className="cd-text-button"
                onClick={() => chooseCategory("All")}
              >
                View all services
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="cd-service-search">
              <Search size={22} />

              <input
                value={search}
                placeholder="Search electricians, plumbers, carpenters..."
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCategory("All");
                  setSavedOnly(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    scrollToSection("cd-professionals");
                  }
                }}
              />

              <button
                className="cd-primary"
                onClick={() =>
                  scrollToSection("cd-professionals")
                }
              >
                Search
                <ArrowRight size={17} />
              </button>
            </div>

            <div className="cd-services-grid">
              {services.map((service) => {
                const Icon = service.icon;

                return (
                  <button
                    key={service.name}
                    className={`cd-service-card ${
                      category === service.name
                        ? "selected"
                        : ""
                    }`}
                    onClick={() =>
                      chooseCategory(service.name)
                    }
                  >
                    <span
                      className={`cd-soft-icon ${service.color}`}
                    >
                      <Icon size={26} />
                    </span>

                    <strong>{service.name}</strong>
                    <small>{service.description}</small>

                    <span className="cd-service-arrow">
                      <ArrowRight size={15} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PROFESSIONALS */}

          <section
            className="cd-section"
            id="cd-professionals"
          >
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  DISCOVER LOCAL TALENT
                </span>

                <h2>
                  {savedOnly
                    ? "Saved professionals"
                    : "Recommended professionals"}
                </h2>

                <p>
                  Compare registered professional profiles,
                  ratings and starting prices.
                </p>
              </div>

              <button
                className="cd-text-button"
                onClick={() => selectMenu("Explore services")}
              >
                View all
                <ArrowRight size={16} />
              </button>
            </div>

            <div className="cd-filter-bar">
              <select
                aria-label="Service category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value)
                }
              >
                <option value="All">
                  All categories
                </option>

                {services.map((item) => (
                  <option
                    key={item.name}
                    value={item.name}
                  >
                    {item.name}
                  </option>
                ))}
              </select>

              <select aria-label="Minimum rating" value={minimumRating} onChange={e=>setMinimumRating(Number(e.target.value))}><option value={0}>All ratings</option><option value={3}>3 stars &amp; above</option><option value={4}>4 stars &amp; above</option><option value={5}>5 stars</option></select>
              <select
                aria-label="Sort professionals"
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value)
                }
              >
                <option value="recommended">
                  Recommended
                </option>
                <option value="rating">
                  Highest rated
                </option>
                
              </select>

              <button
                className={`cd-filter-button ${
                  savedOnly ? "selected" : ""
                }`}
                onClick={() =>
                  setSavedOnly((previous) => !previous)
                }
              >
                <Heart size={16} />
                Saved only
              </button>

              <span className="cd-result-count">
                Showing {Math.min(6, filteredProfessionals.length)} of {filteredProfessionals.length} results
              </span>
            </div>

            <div className="cd-professionals-grid">
              {filteredProfessionals.slice(0, 6).map(
                (professional) => (
                  <article
                    className="cd-professional-card"
                    key={professional.id}
                  >
                    <div className="cd-professional-top">
                      <div
                        className={`cd-professional-avatar ${professional.color}`}
                      >
                        {professional.profilePhoto ? <img src={professional.profilePhoto} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}} /> : professional.initials}
                      </div>

                      <button
                        className={`cd-heart-button ${
                          saved.includes(professional.id)
                            ? "saved"
                            : ""
                        }`}
                        aria-label="Toggle saved professional"
                        onClick={() =>
                          toggleSaved(professional.id)
                        }
                      >
                        <Heart
                          size={20}
                          fill={
                            saved.includes(professional.id)
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    </div>

                    <div className="cd-professional-name">
                      <h3>{professional.name}</h3>
                      {professional.isVerified && <BadgeCheck size={18} />}
                    </div>

                    <p className="cd-profession">
                      {professional.profession}
                    </p>

                    <div className="cd-rating">
                      <Star
                        size={16}
                        fill="currentColor"
                      />

                      <strong>
                        {professional.reviews ? professional.rating : "No reviews yet"}
                      </strong>

                      <span>
                        {professional.reviews > 0 ? `(${professional.reviews} reviews)` : ""}
                      </span>
                    </div>

                    <div className="cd-professional-meta">
                      <span>
                        <MapPin size={15} />
                        {professional.distance}
                      </span>

                      <span>
                        <Clock3 size={15} />
                        {professional.experience}
                      </span>
                    </div>

                    <span
                      className={`cd-status ${
                        professional.available
                          ? "success"
                          : "warning"
                      }`}
                    >
                      <i />
                      {professional.available
                        ? "Available"
                        : professional.availability === "busy" ? "Currently busy" : "Unavailable"}
                    </span>

                    <div className="cd-professional-footer">
                      <div>
                        <small>Pricing</small>
                        <strong>
                          {professional.price == null ? "Quote required" : `₹${professional.price}`}
                        </strong>
                      </div>

                      <button
                        className="cd-secondary"
                        onClick={() =>
                          viewProfessional(professional)
                        }
                      >
                        View profile
                        <ArrowRight size={15} />
                      </button>
                    </div>

                    <button
                      className="cd-primary cd-full-button"
                      disabled={!professional.available}
                      onClick={() =>
                        openBooking(professional)
                      }
                    >
                      <CalendarDays size={17} />

                      {professional.available
                        ? "Request booking"
                        : "Unavailable"}
                    </button>
                    <button type="button" className="cd-secondary cd-full-button" disabled={openingChat} onClick={() => openChat(professional.id)}><MessageCircle size={17} /> Message</button>
                  </article>
                )
              )}
            </div>

            {!discoveryLoading && !discoveryError && !filteredProfessionals.length && (
              <div className="cd-empty-state">
                <Search size={35} />
                <h3>No professionals found</h3>
                <p>
                  Try another service category or
                  change your filters.
                </p>

                <button
                  className="cd-primary"
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                    setSavedOnly(false);
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}

            <p className="cd-demo-note">
              {discoveryError || (discoveryLoading ? "Loading professionals..." : "Registered professionals. Prices are not yet listed; bookings are sent to professionals.")}
            </p>
          </section>

          {/* SERVICE REQUESTS & PROFILE STRENGTH */}

          <div className="cd-two-column">

            <section
              className="cd-panel"
              id="cd-requests"
            >
              <div className="cd-section-heading">
                <div>
                  <span className="cd-eyebrow">
                    SERVICE MANAGEMENT
                  </span>

                  <h2>My service requests</h2>
                </div>

                <button
                  className="cd-text-button"
                  onClick={() => openRequest()}
                >
                  <Plus size={17} />
                  New request
                </button>
              </div>

              {requestError && <p role="alert">{requestError} <button onClick={refreshRequests}>Retry</button></p>}
              {requestLoading && !requests.length ? <p>Loading service requests…</p> : !requests.length ? (
                <div className="cd-empty-state compact">
                  <ClipboardList size={35} />

                  <h3>No service requests yet</h3>

                  <p>
                    Post your first request and describe
                    the work you need done.
                  </p>

                  <button
                    className="cd-primary"
                    onClick={() => openRequest()}
                  >
                    <Plus size={16} />
                    Create request
                  </button>
                </div>
              ) : (
                <div className="cd-request-summary">
                  {[...requests].sort((a,b)=>Number(b.status === "Open")-Number(a.status === "Open") || new Date(b.createdAt)-new Date(a.createdAt)).slice(0,3).map(item => (
                    <article className="cd-request-summary-row" key={item.id}>
                      <span className="cd-soft-icon teal"><ClipboardList size={19}/></span>
                      <div className="cd-request-summary-copy">
                        <strong>{item.title}</strong>
                        <p>{item.category} · {item.location}</p>
                        <small>{item.budget == null ? "Budget not specified" : formatBookingPrice(item.budget)}{item.date ? ` · ${item.date}` : ""}</small>
                        <small>Posted {new Date(item.createdAt).toLocaleString("en-IN", {dateStyle:"medium",timeStyle:"short"})}</small>
                      </div>
                      <div className="cd-request-summary-actions">
                        <span className={`cd-request-state ${item.status.toLowerCase()}`}>{item.status}</span>
                        {item.status === "Open" && <button className="cd-danger-button" disabled={requestBusy} onClick={()=>cancelRequest(item.id)}>Cancel</button>}
                      </div>
                    </article>
                  ))}
                  <button className="cd-text-button cd-request-summary-link" onClick={()=>navigate("/customer/requests")}>View all requests ({requests.length}) <ArrowRight size={16}/></button>
                </div>
              )}
            </section>

            {/* PROFILE COMPLETION */}

            <section className="cd-panel cd-profile-strength">
              <span className="cd-soft-icon teal">
                <UserRound size={25} />
              </span>

              <h2>Complete your profile</h2>

              <p>
                Keep your account updated for a better
                service experience.
              </p>

              <div className="cd-progress-heading">
                <span>Profile strength</span>
                <strong>{profileCompletion}%</strong>
              </div>

              <div className="cd-progress-track">
                <div
                  style={{
                    width: `${profileCompletion}%`,
                  }}
                />
              </div>

              <div className="cd-profile-checklist">
                {[
                  ["Full name", profile.name],
                  ["Email address", profile.email],
                  ["Phone number", profile.phone],
                  ["Service location", profile.location],
                  ["Profile photo", profile.photo],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className={value ? "completed" : ""}
                  >
                    <CheckCircle2 size={17} />
                    {label}
                  </div>
                ))}
              </div>

              <button
                className="cd-primary cd-full-button"
                onClick={openProfile}
              >
                Update my profile
                <ArrowRight size={17} />
              </button>
            </section>
          </div>

          {/* BOOKINGS */}

          <section
            className="cd-panel cd-section"
            id="cd-bookings"
          >
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  YOUR SERVICE SCHEDULE
                </span>

                <h2>My bookings</h2>

                <p>
                  Manage your upcoming and previous
                  service requests.
                </p>
              </div>

              <button
                className="cd-text-button"
                onClick={() =>
                  selectMenu("Explore services")
                }
              >
                Find professionals
                <ArrowRight size={16} />
              </button>
            </div>

            {!bookings.length ? (
              <div className="cd-empty-state">
                <CalendarDays size={38} />
                <h3>{bookingLoading ? "Loading bookings..." : bookingError ? "Unable to load bookings" : "No bookings yet"}</h3>

                <p>
                  Your service booking requests will
                  appear here.
                </p>

                <button
                  className="cd-primary"
                  onClick={() =>
                    selectMenu("Explore services")
                  }
                >
                  Book a service
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <div className="cd-table-wrap">
                <table className="cd-table">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Professional</th>
                      <th>Scheduled date</th>
                      <th>Pricing</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {bookings.map((item) => (
                      <tr key={item.id}>
                        <td>{item.service}</td>
                        <td>{item.professional}{item.professionalId && <div><button type="button" className="cd-text-button" disabled={openingChat} onClick={() => openChat(item.professionalId)}><MessageCircle size={15} /> Message</button></div>}</td>
                        <td>{item.date}<small className="sln-booking-time">{bookingActivityTime(item)}</small></td>
                        <td>{formatBookingPrice(item.price ?? item.quotedPrice)}
                          {item.status === "Quoted" && <div><small>Awaiting your approval</small></div>}
                          {item.quotationNote && <p style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap",maxWidth:240}}>{item.quotationNote}</p>}
                        </td>

                        <td>
                          <span
                            className="cd-status" style={getBookingStatusColor(item.status)}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          {item.status === "Quoted" && (
                    <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:8}}>
                      <button className="cd-primary" disabled={bookingBusy} onClick={() => decideQuotation(item, "approve")}>Approve quotation</button>
                      <button className="cd-danger-button" disabled={bookingBusy} onClick={() => decideQuotation(item, "reject")}>Reject quotation</button>
                    </div>
                  )}
                          {["Pending", "Quoted", "Accepted"].includes(item.status) ? (
                            <button
                              className="cd-danger-button"
                              disabled={bookingBusy}
                              onClick={() =>
                                cancelBooking(item.id)
                              }
                            >
                              Cancel
                            </button>
                          ) : item.status === "Completed" && Number.isSafeInteger(item.price) && item.price > 0 ? (
                            <BookingPayment booking={item}/>
                          ) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ACTIVITY AND MESSAGES */}

          <div className="cd-equal-columns">

            <section className="cd-panel">
              <div className="cd-section-heading">
                <div>
                  <span className="cd-eyebrow">
                    YOUR TIMELINE
                  </span>

                  <h2>Recent activity</h2>
                </div>

                <Clock3 size={21} />
              </div>

              <div className="cd-activity-list">
                {activities.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div
                      className="cd-activity"
                      key={item.id}
                    >
                      <span className="cd-soft-icon teal">
                        <Icon size={19} />
                      </span>

                      <div>
                        <strong>{item.title}</strong>
                        <p>{item.description}</p>

                        <small>
                          {new Date(
                            item.timestamp
                          ).toLocaleDateString("en-IN")}
                        </small>
                      </div>
                    </div>
                  );
                })}

                <div className="cd-activity">
                  <span className="cd-soft-icon green">
                    <CheckCircle2 size={19} />
                  </span>

                  <div>
                    <strong>Welcome to SkillLink</strong>

                    <p>
                      Your customer workspace is ready.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section className="cd-panel">
              <div className="cd-section-heading">
                <div>
                  <span className="cd-eyebrow">
                    STAY CONNECTED
                  </span>

                  <h2>Messages & quotations</h2>
                </div>

                <MessageCircle size={22} />
              </div>

              {messaging.error && <p role="alert">{messaging.error}</p>}
              <p className="cd-demo-note">{messaging.connected ? "Live messaging connected" : "Connecting / refreshing messages"} · {messaging.totalUnreadCount} unread</p>
              {messaging.conversations.length ? (
                <div className="cd-activity-list">
                  {messaging.conversations.slice(0, 5).map(chat => (
                    <button type="button" key={chat.id} className="cd-quick-card" style={{width:"100%",textAlign:"left",marginBottom:8}} onClick={() => navigate(`/customer/messages?conversation=${encodeURIComponent(chat.id)}`)}>
                      <span className="cd-soft-icon teal"><MessageCircle size={19} /></span>
                      <span className="cd-quick-copy" style={{minWidth:0,overflowWrap:"anywhere"}}><strong>{chat.participant?.name || "Professional"}</strong><small>{chat.lastMessageText || "Start a conversation"}</small><small>{formatMessageTime(chat.lastMessageAt)} {chat.unreadCount > 0 ? ` · ${chat.unreadCount} unread` : ""}</small></span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              ) : <div className="cd-empty-state compact"><MessageCircle size={36}/><h3>{messaging.loading ? "Loading conversations..." : "No conversations yet"}</h3><p>Message a professional to start a conversation.</p></div>}
              <button className="cd-secondary" onClick={() => navigate("/customer/messages")}>Open messages <ArrowRight size={16}/></button>
            </section>
          </div>

          {/* SERVICE DISCOVERY PROMOTION */}

          <section className="cd-promotion">
            <div className="cd-promotion-icon">
              <Gift size={38} />
            </div>

            <div>
              <span className="cd-eyebrow">
                SMARTER SERVICE DISCOVERY
              </span>

              <h2>Find the right skill at the right price.</h2>

              <p>
                Explore profiles, compare
                professionals and request quotations
                before making a decision.
              </p>
            </div>

            <button
              className="cd-primary"
              onClick={() => {
                setSort("recommended");
                setCategory("All");
                setSearch("");
                setSavedOnly(false);
                scrollToSection("cd-professionals");
              }}
            >
              Explore professionals
              <ArrowRight size={17} />
            </button>
          </section>

          {/* HOW IT WORKS */}

          <section className="cd-section">
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  SIMPLE & CONVENIENT
                </span>

                <h2>How SkillLink works</h2>

                <p>
                  Your service journey in three simple
                  steps.
                </p>
              </div>
            </div>

            <div className="cd-how-grid">
              {[
                {
                  number: "01",
                  icon: Search,
                  title: "Discover professionals",
                  text: "Browse services and find professionals who match your requirements.",
                },
                {
                  number: "02",
                  icon: ClipboardList,
                  title: "Request a service",
                  text: "Describe your requirements, preferred date and expected budget.",
                },
                {
                  number: "03",
                  icon: CheckCircle2,
                  title: "Manage your booking",
                  text: "Keep track of service requests, quotations and booking updates.",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    className="cd-how-card"
                    key={item.number}
                  >
                    <div className="cd-how-top">
                      <span className="cd-soft-icon teal">
                        <Icon size={25} />
                      </span>

                      <strong>{item.number}</strong>
                    </div>

                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* TRUST & SAFETY */}

          <section className="cd-section">
            <div className="cd-section-heading">
              <div>
                <span className="cd-eyebrow">
                  CUSTOMER FIRST
                </span>

                <h2>Your trust matters</h2>
              </div>
            </div>

            <div className="cd-trust-grid">
              {[
                {
                  icon: ShieldCheck,
                  title: "Professional verification",
                  text: "Review professional credentials before confirming work.",
                },
                {
                  icon: IndianRupee,
                  title: "Transparent pricing",
                  text: "Discuss charges and materials before accepting a quotation.",
                },
                {
                  icon: Headphones,
                  title: "Customer assistance",
                  text: "Find guidance for your service and account questions.",
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    className="cd-trust-card"
                    key={item.title}
                  >
                    <Icon size={26} />

                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* AI PROMOTIONAL BANNER */}

          <section className="cd-ai-banner">
            <div className="cd-ai-banner-icon">
              <Bot size={43} />
            </div>

            <div>
              <span className="cd-welcome-label">
                <Sparkles size={15} />
                INTELLIGENT SERVICE ASSISTANT
              </span>

              <h2>Not sure which service you need?</h2>

              <p>
                Describe your problem to SkillLink AI
                and get help choosing the right
                professional.
              </p>
            </div>

            <button
              className="cd-white-button"
              onClick={() => setAiOpen(true)}
            >
              <Sparkles size={18} />
              Ask SkillLink AI
              <ArrowRight size={16} />
            </button>
          </section>

          {/* MAIN FOOTER */}

          <footer className="cd-footer">
            <div>
              <strong>SkillLink</strong>

              <span>
                Where skills meet opportunities.
              </span>
            </div>

            <span>
              © 2026 SkillLink · Team TheCore
            </span>
          </footer>
        </div>
      </main>

      {/* MOBILE BOTTOM NAVIGATION */}

      <nav className="cd-mobile-nav">
        {[
          {
            name: "Overview",
            label: "Home",
            icon: Home,
          },
          {
            name: "Explore services",
            label: "Explore",
            icon: Compass,
          },
          {
            name: "My bookings",
            label: "Bookings",
            icon: CalendarDays,
          },
          {
            name: "Messages",
            label: "Messages",
            icon: MessageCircle,
          },
          {
            name: "Profile",
            label: "Profile",
            icon: UserRound,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.name}
              className={
                activeNav === item.name ? "active" : ""
              }
              onClick={() =>
                item.name === "Profile"
                  ? openProfile()
                  : selectMenu(item.name)
              }
            >
              <Icon size={21} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* =====================================
          MODAL SYSTEM
      ===================================== */}

      {modal && (
        <div
          className="cd-modal-overlay"
          onClick={() => setModal("")}
        >
          <section
            className="cd-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Customer dashboard dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="cd-modal-close"
              aria-label="Close dialog"
              onClick={() => setModal("")}
            >
              <X size={22} />
            </button>

            {/* SERVICE REQUEST FORM */}

            {modal === "request" && (
              <>
                <span className="cd-soft-icon teal">
                  <ClipboardList size={26} />
                </span>

                <h2>Post a service request</h2>

                <p className="cd-modal-description">
                  Tell us what work you need done.
                </p>

                <form
                  className="cd-form"
                  onSubmit={submitRequest}
                >
                  <label>
                    Service title

                    <input
                      required
                      placeholder="Example: Repair leaking tap"
                      value={request.title}
                      onChange={(event) =>
                        setRequest({
                          ...request,
                          title: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Service category

                    <select
                      required
                      value={request.category}
                      onChange={(event) =>
                        setRequest({
                          ...request,
                          category: event.target.value,
                        })
                      }
                    >
                      <option value="">
                        Select category
                      </option>

                      {services.map((item) => (
                        <option
                          key={item.name}
                          value={item.name}
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Describe your requirements

                    <textarea
                      required
                      rows={4}
                      placeholder="Explain the work you need..."
                      value={request.description}
                      onChange={(event) =>
                        setRequest({
                          ...request,
                          description: event.target.value,
                        })
                      }
                    />
                  </label>

                  <label>
                    Service location

                    <input
                      required
                      placeholder="City or locality"
                      value={request.location}
                      onChange={(event) =>
                        setRequest({
                          ...request,
                          location: event.target.value,
                        })
                      }
                    />
                  </label>

                  <div className="cd-form-grid">
                    <label>
                      Preferred date

                      <input
                        required
                        type="date"
                        min={localToday}
                        value={request.date}
                        onChange={(event) =>
                          setRequest({
                            ...request,
                            date: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label>
                      Expected budget (₹)

                      <input
                        required
                        type="number"
                        min="1"
                        placeholder="500"
                        value={request.budget}
                        onChange={(event) =>
                          setRequest({
                            ...request,
                            budget: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>

                  <p className="cd-demo-note">
                    Your request is published to matching professionals.
                  </p>

                  <button
                    className="cd-primary cd-full-button"
                    type="submit"
                    disabled={requestBusy}
                  >
                    {requestBusy ? "Posting…" : "Submit service request"}
                    <ArrowRight size={18} />
                  </button>
                </form>
              </>
            )}

            {/* PROFESSIONAL PROFILE PREVIEW */}

            {modal === "professional" &&
              selectedProfessional && (
                <>
                  <div
                    className={`cd-professional-avatar cd-large-avatar ${selectedProfessional.color}`}
                  >
                    {selectedProfessional.profilePhoto ? <img src={selectedProfessional.profilePhoto} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}} /> : selectedProfessional.initials}
                  </div>

                  <h2>{selectedProfessional.name}</h2>

                  <p className="cd-modal-description">
                    {selectedProfessional.profession}
                  </p>

                  <div className="cd-modal-profile-grid">
                    <div>
                      <small>Rating</small>
                      <strong>
                        {selectedProfessional.reviews ? `★ ${selectedProfessional.rating}` : "No reviews yet"}
                      </strong>
                    </div>

                    <div>
                      <small>Experience</small>
                      <strong>
                        {selectedProfessional.experience}
                      </strong>
                    </div>

                    <div>
                      <small>Pricing</small>
                      <strong>
                        {selectedProfessional.price == null ? "Quote required" : `₹${selectedProfessional.price}`}
                      </strong>
                    </div>

                    <div>
                      <small>Location</small>
                      <strong>
                        {selectedProfessional.distance}
                      </strong>
                    </div>
                  </div>

                  <h3>Service overview</h3>

                  <p className="cd-modal-description">
                    {selectedProfessional.about || "No introduction provided."}
                    <br />{selectedProfessional.skills.join(", ")}
                  </p>

                  <CustomerReviewSection key={selectedProfessional.id} person={selectedProfessional}/>
                  <p className="cd-demo-note">
                    {selectedProfessional.isVerified ? "Verified account" : "Account not verified"}
                  </p>

                  <div className="cd-modal-actions">
                    <button type="button" className="cd-secondary" disabled={openingChat} onClick={() => openChat(selectedProfessional.id)}><MessageCircle size={17}/> Message</button>
                    <button
                      className="cd-secondary"
                      onClick={() =>
                        toggleSaved(selectedProfessional.id)
                      }
                    >
                      <Heart size={18} />

                      {saved.includes(
                        selectedProfessional.id
                      )
                        ? "Saved"
                        : "Save profile"}
                    </button>

                    <button
                      className="cd-primary"
                      disabled={
                        !selectedProfessional.available
                      }
                      onClick={() =>
                        openBooking(selectedProfessional)
                      }
                    >
                      Request booking
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </>
              )}

            {/* BOOKING FORM */}

            {modal === "booking" &&
              selectedProfessional && (
                <>
                  <span className="cd-soft-icon teal">
                    <CalendarDays size={25} />
                  </span>

                  <h2>Request a booking</h2>

                  <p className="cd-modal-description">
                    {selectedProfessional.name} ·{" "}
                    {selectedProfessional.category}
                  </p>

                  <form
                    className="cd-form"
                    onSubmit={submitBooking}
                  >
                    <label>
                      Preferred service date

                      <input
                        required
                        type="date"
                        min={localToday}
                        value={bookingDate}
                        onChange={(event) =>
                          setBookingDate(event.target.value)
                        }
                      />
                    </label>

                    <label>
                      Service requirements

                      <textarea
                        required
                        rows={5}
                        value={bookingNote}
                        placeholder="Describe your service requirements..."
                        onChange={(event) =>
                          setBookingNote(event.target.value)
                        }
                      />
                    </label>

                    <div className="cd-price-summary">
                      <span>Pricing</span>

                      <strong>
                        {selectedProfessional.price == null ? "Quote required" : `₹${selectedProfessional.price}`}
                      </strong>
                    </div>

                    <p className="cd-demo-note">
                      This sends a booking request to the professional. No payment is collected.
                    </p>

                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="cd-primary cd-full-button"
                    >
                      {bookingBusy ? "Sending..." : "Create booking request"}
                      <ArrowRight size={18} />
                    </button>
                  </form>
                </>
              )}

            {/* MESSAGES */}

            {modal === "messages" && (
              <><h2>Messages & quotations</h2><p>{messaging.totalUnreadCount} unread messages</p><button className="cd-primary" onClick={() => navigate("/customer/messages")}>Open messages <ArrowRight size={16}/></button></>
            )}

            {/* PAYMENTS */}

            {modal === "payments" && (
              <>
                <span className="cd-soft-icon teal">
                  <Wallet size={25} />
                </span>

                <h2>Payments & invoices</h2>

                <div className="cd-payment-summary">
                  <small>Total recorded payments</small>
                  <strong>₹0.00</strong>
                  <span>No payment transactions</span>
                </div>

                <p className="cd-modal-description">
                  Payment history, invoices and online
                  transactions will be available after
                  payment gateway integration.
                </p>
              </>
            )}

            {/* SUPPORT */}

            {modal === "support" && (
              <>
                <span className="cd-soft-icon teal">
                  <Headphones size={26} />
                </span>

                <h2>Help & support</h2>

                <p className="cd-modal-description">
                  How can we help you today?
                </p>

                <div className="cd-faq-list">
                  {[
                    [
                      "How do I book a professional?",
                      "Explore services, choose a professional and click Request booking.",
                    ],
                    [
                      "How do I cancel a request?",
                      "Open My requests or My bookings and select Cancel beside the relevant record.",
                    ],
                    [
                      "How do I update my account?",
                      "Click your profile card and update your personal information.",
                    ],
                    [
                      "Are these live professionals?",
                      "No. The current dashboard uses sample listings and locally saved records.",
                    ],
                  ].map(([question, answer]) => (
                    <details key={question}>
                      <summary>{question}</summary>
                      <p>{answer}</p>
                    </details>
                  ))}
                </div>

                <button
                  className="cd-primary cd-full-button"
                  onClick={() => {
                    setModal("");
                    setAiOpen(true);
                  }}
                >
                  <Bot size={19} />
                  Ask SkillLink AI
                </button>
              </>
            )}
          </section>
        </div>
      )}

      {/* =====================================
          FLOATING AI POPUP
      ===================================== */}

      <div className="cd-ai-widget">
        {aiOpen && (
          <section
            className="cd-ai-panel"
            aria-label="SkillLink AI assistant"
          >
            <header className="cd-ai-header">
              <span className="cd-ai-avatar">
                <Bot size={25} />
              </span>

              <div>
                <strong>SkillLink AI</strong>

                <small>
                  <i />
                  Customer service assistant
                </small>
              </div>

              <button
                aria-label="Close AI assistant"
                onClick={() => setAiOpen(false)}
              >
                <X size={21} />
              </button>
            </header>

            <SkillLinkAI role="customer" compact />
          </section>
        )}

        <button
          className={`cd-ai-launcher ${
            aiOpen ? "opened" : ""
          }`}
          aria-label={
            aiOpen
              ? "Close SkillLink AI"
              : "Open SkillLink AI"
          }
          onClick={() =>
            setAiOpen((previous) => !previous)
          }
        >
          {aiOpen ? (
            <X size={27} />
          ) : (
            <>
              <Sparkles size={26} />
              <span className="cd-ai-launcher-dot" />
            </>
          )}
        </button>
      </div>

      {/* TOAST MESSAGE */}

      {toast && (
        <div className="cd-toast" role="status">
          <CircleHelp size={20} />

          <span>{toast}</span>

          <button
            aria-label="Dismiss message"
            onClick={() => setToast("")}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
