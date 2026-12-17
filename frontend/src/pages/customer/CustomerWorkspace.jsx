import ProfessionalPagination from "./ProfessionalPagination";
import { useSession } from "../auth/SessionContext";
import SkillLinkAI from "../../components/common/SkillLinkAI";
import ProfessionalReviewProfile from "./ProfessionalReviewProfile";
import BookingReview, {useBookingReviews} from "../../components/common/BookingReview";
import PaymentHistory from "../../components/common/PaymentHistory";
import BookingPayment from "../../components/common/BookingPayment";
import NotificationCenter, {NotificationCount} from "../../components/common/NotificationCenter";
import NotificationBell from "../../components/common/NotificationBell";
import PremiumMessenger from "../../components/common/PremiumMessenger";
import { useRequests } from "../auth/useRequests";
import { useMessages, createConversation } from "../auth/useMessages";
import { useBookings, bookingActivityTime, formatBookingPrice, getBookingStatusColor } from "../auth/useBookings";
import { authRequest } from "../auth/authApi";
import { useProfessionals } from "./useProfessionals";

import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  Activity, Compass, ClipboardList, CalendarDays,
  MessageCircle, Heart, Wallet, Bot, Settings,
  Headphones, Search, Bell, ChevronRight, ArrowLeft,
  Zap, Menu, X, MapPin, Star, ShieldCheck, Plus,
  Send, Clock3, CheckCircle2, UserRound, Wrench,
  IndianRupee, Sparkles, Mail, Phone, HelpCircle,
  Trash2, ArrowRight, Bookmark, CreditCard, LogOut
} from "lucide-react";
import "./CustomerWorkspace.css";
import "../../components/common/StaticSidebar.css";
import "./ApplicationReviewModal.css";
import { createPortal } from "react-dom";

const NAVIGATION = [
  { label: "Overview", path: "dashboard", icon: Activity },
  { label: "Explore services", path: "services", icon: Compass },
  { label: "My requests", path: "requests", icon: ClipboardList },
  { label: "My bookings", path: "bookings", icon: CalendarDays },
  { label: "Messages", path: "messages", icon: MessageCircle },
  { label: "Notifications", path: "notifications", icon: Bell },
  { label: "Saved professionals", path: "saved", icon: Heart },
  { label: "Payments", path: "payments", icon: Wallet },
  { label: "SkillLink AI", path: "ai", icon: Bot },
  { label: "Settings", path: "settings", icon: Settings },
  { label: "Help & support", path: "support", icon: Headphones }
];

const PAGE_INFO = {
 notifications:{title:"Notifications",description:"Stay updated with your service activity."},
  services: {
    title: "Explore services",
    description: "Discover skilled professionals for your everyday needs."
  },
  requests: {
    title: "My requests",
    description: "Create, manage and track your service requests."
  },
  bookings: {
    title: "My bookings",
    description: "Manage your upcoming and previous service appointments."
  },
  messages: {
    title: "Messages",
    description: "Stay connected with your service professionals."
  },
  saved: {
    title: "Saved professionals",
    description: "Find all your favourite professionals in one place."
  },
  payments: {
    title: "Payments",
    description: "Manage your payments, invoices and transaction history."
  },
  ai: {
    title: "SkillLink AI",
    description: "Your intelligent assistant for everyday service needs."
  },
  settings: {
    title: "Settings",
    description: "Manage your account and personal preferences."
  },
  support: {
    title: "Help & support",
    description: "We are here to make your SkillLink experience better."
  },
  search: {
    title: "Search workspace",
    description: "Find services, professionals and workspace features."
  }
};

const SERVICES = [
  "Electrician", "Plumber", "Carpenter", "Painting",
  "Mechanic", "AC Repair", "Cleaning", "Mason",
  "Gardener", "Appliance Repair"
];



const FAQS = [
  {
    question: "How do I book a professional?",
    answer: "Open Explore services, choose a professional and select Book now. Choose your preferred appointment date."
  },
  {
    question: "How can I cancel a booking?",
    answer: "Open My bookings and select Cancel booking on the relevant appointment."
  },
  {
    question: "How can I save a professional?",
    answer: "Click the heart icon on a professional card. You can access them from Saved professionals."
  },
  {
    question: "How do payments work?",
    answer: "Online payment processing will become available after payment gateway integration."
  },
  {
    question: "How do I contact customer support?",
    answer: "Use the support ticket form on this page. In this frontend version, tickets are saved locally."
  }
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

function EmptyState({ icon: Icon, title, description, action, onAction }) {
  return (
    <div className="cw-empty">
      <div className="cw-empty-icon"><Icon size={34} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && (
        <button className="cw-primary" onClick={onAction}>
          {action}<ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="cw-stat">
      <div className="cw-stat-icon"><Icon size={22} /></div>
      <p>{label}</p>
      <h2>{value}</h2>
      <small>{detail}</small>
    </div>
  );
}

export default function CustomerWorkspace() {
  const { user } = useSession();
  return <WorkspaceContent key={user.id} user={user}/>;
}
function ApplicationReviewModal({children, busy, onClose}) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    return () => { if (node.open) node.close(); if (previous?.isConnected) previous.focus(); };
  }, []);
  return createPortal(<dialog ref={dialog} className="sl-review-dialog" aria-labelledby="sl-review-title"
    onCancel={event => {event.preventDefault(); if (!busy) onClose();}}
    onClick={event => {if (event.target === event.currentTarget && !busy) onClose();}}>
    <div className="sl-review-inner">
      <header className="sl-review-header"><div><h2 id="sl-review-title">Received applications</h2><p>Review quotations and choose your professional.</p></div>
      <button type="button" autoFocus className="sl-review-close" aria-label="Close applications" disabled={busy} onClick={onClose}><X size={22}/></button></header>
      <div className="sl-review-body" aria-busy={busy}>{children}</div>
    </div>
  </dialog>, document.body);
}

function WorkspaceContent({user}) {
  const { professionals: PROFESSIONALS, loading: discoveryLoading, error: discoveryError } = useProfessionals();
  const { section } = useParams();
  const navigate = useNavigate();
  const page = PAGE_INFO[section];

  const [profile] = useState(() => ({...user, photo: user.profilePhoto, location: user.location || [user.city,user.district,user.state].filter(Boolean).join(", ")}));

  const [saved, setSaved] = useState(() =>
    readStorage(`skilllinkCustomerSaved:${user.id}`, [])
  );

  const requestApi = useRequests();
  const { requests } = requestApi;
  const [review,setReview]=useState(null),[reviewBusy,setReviewBusy]=useState(false),[reviewError,setReviewError]=useState("");
  const [reviewOpen,setReviewOpen]=useState(false);
  const [confirmApplication,setConfirmApplication]=useState(null);
  useEffect(()=>{if(section!=="requests"){setReviewOpen(false);setReview(null);}},[section]);
  function closeReview(){setConfirmApplication(null);setReviewOpen(false);setReview(null);setReviewError("");}
  async function viewApplications(id){setReviewOpen(true);setReviewBusy(true);setReviewError("");try{setReview(await requestApi.getApplications(id));}catch(e){setReviewError(e.message);}finally{setReviewBusy(false);}}
  async function decideApplication(a,decision){if(reviewBusy)return;setConfirmApplication(null);setReviewBusy(true);setReviewError("");try{await requestApi.decide(review.request.id,a.id,decision);await viewApplications(review.request.id);await requestApi.refresh();await refreshBookings();}catch(e){setReviewError(e.message);}finally{setReviewBusy(false);}}


  const bookingReviews = useBookingReviews();
  const { bookings, loading: bookingLoading, error: bookingError, busy: bookingBusy, addBooking, changeStatus, refreshBookings , respondQuotation } = useBookings();

  const messaging = useMessages(user.id);
  const location = useLocation();
  const chatId = new URLSearchParams(location.search).get("conversation");
  const chatLock = useRef(false);
  const [openingChat, setOpeningChat] = useState(false);
  useEffect(() => {
    const target = section === "messages" ? chatId : null;
    if (target !== messaging.activeConversationId) messaging.selectConversation(target);
  }, [section, chatId, messaging.activeConversationId, messaging.selectConversation]);
  async function openChat(id) {
    if (!id || chatLock.current) return;
    chatLock.current = true; setOpeningChat(true);
    try {
      const {conversation} = await createConversation(id);
      if (!conversation?.id) throw new Error("Unable to open conversation");
      await messaging.refreshConversations();
      navigate(`/customer/messages?conversation=${encodeURIComponent(conversation.id)}`);
    } catch(e) { setNotice(e.message); }
    finally { chatLock.current = false; setOpeningChat(false); }
  }

  const [tickets, setTickets] = useState(() =>
    readStorage(`skilllinkCustomerSupportTickets:${user.id}`, [])
  );

  const [preferences, setPreferences] = useState(() =>
    readStorage(`skilllinkCustomerPreferences:${user.id}`, {
      bookingUpdates: true,
      emailNotifications: true,
      offers: false,
      recommendations: true
    })
  );

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [minimumRating, setMinimumRating] = useState(0);
  const [reviewProfile, setReviewProfile] = useState(null);
  const [sort, setSort] = useState("recommended");
  const [statusFilter, setStatusFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  async function logout() {
    if (loggingOut || !window.confirm("Log out of SkillLink?")) return;
    setLoggingOut(true);
    try { await authRequest("/logout", {}); navigate("/login", { replace: true }); }
    catch (error) { setNotice(error.message || "Logout failed. Please try again."); }
    finally { setLoggingOut(false); }
  }
  const [modal, setModal] = useState(null);
  const [selectedProfessional, setSelectedProfessional] = useState(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingNote, setBookingNote] = useState("");
  const [openFAQ, setOpenFAQ] = useState(null);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketDescription, setTicketDescription] = useState("");

  const [requestForm, setRequestForm] = useState({
    title: "", category: "", description: "",
    location: profile.location || "", date: "", budget: ""
  });

  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm SkillLink AI. How can I help you find the right service today?"
    }
  ]);

  const customerName = profile.name || "Customer";
  const initials = customerName.split(" ").slice(0, 2)
    .map(word => word[0]).join("").toUpperCase();

  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  useEffect(() => {
    const records = {
      skilllinkCustomerSaved: saved,
      skilllinkCustomerSupportTickets: tickets,
      skilllinkCustomerPreferences: preferences
    };

    try {
      Object.entries(records).forEach(([key, value]) => {
        localStorage.setItem(`${key}:${user.id}`, JSON.stringify(value));
      });
    } catch {
      setNotice("Unable to save changes to browser storage.");
    }
  }, [saved, tickets, preferences]);

  useEffect(() => {
    setQuery("");
    setCategory("All");
    setStatusFilter("All");
    setMobileOpen(false);
    setModal(null);
    window.scrollTo(0, 0);
  }, [section]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function go(path) {
    navigate(`/customer/${path}`);
    setMobileOpen(false);
  }

  function toggleSaved(id) {
    setSaved(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    );
  }

  function openBooking(professional) {
    setSelectedProfessional(professional);
    setBookingDate("");
    setBookingNote("");
    setModal("booking");
  }

  async function createBooking(event) {
    event.preventDefault();
    if (bookingBusy) return;
    if (!selectedProfessional || !bookingDate || bookingDate < minDate || !bookingNote.trim()) {
      setNotice("Please enter valid booking details.");
      return;
    }
    try {
      await addBooking({ professionalId: selectedProfessional.id, date: bookingDate, note: bookingNote.trim() });
      setModal(null);
      setNotice("Booking request sent successfully.");
      go("bookings");
    } catch (error) {
      setNotice(error.message);
    }
  }

  async function createRequest(event) {
    event.preventDefault();
    if (requestApi.busy) return;
    if (requestForm.date && requestForm.date < minDate) return;
    try {
      await requestApi.create({...requestForm,budget:requestForm.budget === "" ? null : Number(requestForm.budget)});
      setRequestForm({title:"",category:"",description:"",location:profile.location || "",date:"",budget:""});
      setModal(null); setNotice("Service request created successfully.");
    } catch(e) { setNotice(e.message); }
  }
  async function cancelRequest(id) {
    if(requestApi.busy || !window.confirm("Cancel this service request?")) return;
    try { await requestApi.cancel(id); setNotice("Request cancelled."); }
    catch(e) { setNotice(e.message); }
  }

  async function decideQuotation(item, decision) {
    if (bookingBusy || item.status !== "Quoted") return;
    const amount = item.quotedPrice ?? item.price;
    if (decision === "approve" && (!Number.isSafeInteger(amount) || amount < 1)) {
      setNotice("Invalid quotation amount. Please refresh.");
      return;
    }
    if (!window.confirm(decision === "approve"
      ? `Approve quotation of ${formatBookingPrice(amount)}? No payment will be collected now.`
      : "Reject this quotation and close the booking?")) return;
    try {
      await respondQuotation(item.id, decision);
      setNotice(decision === "approve" ? "Quotation approved. Booking confirmed." : "Quotation rejected.");
    } catch (error) { setNotice(error.message || "Unable to respond to quotation."); }
  }

  async function cancelBooking(id) {
    if (bookingBusy || !window.confirm("Cancel this booking?")) return;
    try {
      await changeStatus(id, "Cancelled");
      setNotice("Booking cancelled.");
    } catch (error) {
      setNotice(error.message);
    }
  }

  function submitTicket(event) {
    event.preventDefault();
    if (!ticketSubject.trim() || !ticketDescription.trim()) return;

    setTickets(previous => [
      {
        id: Date.now(),
        subject: ticketSubject,
        description: ticketDescription,
        status: "Saved locally",
        date: new Date().toLocaleDateString()
      },
      ...previous
    ]);

    setTicketSubject("");
    setTicketDescription("");
    setNotice("Support ticket saved locally.");
  }

  async function sendAI(value = aiInput) {
    if (!value.trim() || aiLoading) return;

    const nextMessages = [
      ...aiMessages,
      { role: "user", content: value.trim() }
    ];

    setAiMessages(nextMessages);
    setAiInput("");
    setAiLoading(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);

    let reply;

    try {
      const response = await fetch("/api/skilllink-ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
        signal: controller.signal
      });

      if (!response.ok) throw new Error("AI unavailable");

      const data = await response.json();
      reply = data?.message?.content || data?.reply;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Invalid response");
      }
    } catch {
      const text = value.toLowerCase();

      if (text.includes("water") || text.includes("leak")) {
        reply = "A plumber may be able to help. You can browse plumbing professionals under Explore services.";
      } else if (text.includes("electric")) {
        reply = "Choose Electrician under Explore services to compare available professionals.";
      } else if (text.includes("ac")) {
        reply = "Visit the AC Repair category to explore air conditioning service options.";
      } else {
        reply = "You can explore services, create a service request or compare professionals using your customer workspace.";
      }

      reply += " (Local assistant response)";
    } finally {
      clearTimeout(timer);
      setAiLoading(false);
    }

    setAiMessages(previous => [
      ...previous, { role: "assistant", content: reply }
    ]);
  }

  const filteredProfessionals = PROFESSIONALS.filter(person => {
    const matchesCategory =
      category === "All" || person.category === category;

    const matchesSearch =
      `${person.name} ${person.category} ${person.distance} ${person.skills.join(" ")}`.toLowerCase()
        .includes(query.toLowerCase());

    return matchesCategory && matchesSearch && (!minimumRating || (person.reviews > 0 && person.rating >= minimumRating));
  }).sort((a, b) => {
    if (sort === "price") return a.price - b.price;
    if (sort === "rating") return b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name);
    return a.name.localeCompare(b.name);
  });

  const activeBookings = bookings.filter(item =>
    ["Pending", "Quoted", "Accepted"].includes(item.status)
  );

  const activeRequests = requests.filter(item =>
    item.status !== "Cancelled" && item.status !== "Completed"
  );

  function renderProfessional(person) {
    return (
      <article className="cw-professional" key={person.id}>
        <div className="cw-professional-top">
          <div className="cw-person-avatar">
            {person.profilePhoto ? <img src={person.profilePhoto} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"inherit"}} /> : person.initials}
          </div>

          <button
            className={`cw-icon-button ${saved.includes(person.id) ? "cw-saved" : ""}`}
            onClick={() => toggleSaved(person.id)}
            aria-label="Toggle saved professional"
          >
            <Heart
              size={20}
              fill={saved.includes(person.id) ? "currentColor" : "none"}
            />
          </button>
        </div>

        <h3>{person.name}</h3>
        <p>{person.category}</p>

        <div className="cw-person-rating">
          <Star size={16} fill="#f59e0b" color="#f59e0b" />
          <strong>{person.reviews ? `${person.rating}/5` : "No reviews yet"}</strong>
          {person.reviews > 0 && <span>({person.reviews} reviews)</span>}
        </div>

        <div className="cw-person-details">
          <span><MapPin size={15} />{person.distance}</span>
          <span><Wrench size={15} />{person.experience}</span>
        </div>

        <div className="cw-person-bottom">
          <div>
            <small>Pricing</small>
            <h3>{person.price == null ? "Quote required" : `₹${person.price}`}</h3>
          </div>
          <span className={`cw-status ${person.unavailable ? "cancelled" : ""}`}>
            {person.availability === "busy" ? "Busy" : person.unavailable ? "Unavailable" : "Available"}
          </span>
        </div>

        <button type="button" className="cw-secondary" onClick={() => setReviewProfile(person)}>View profile &amp; reviews</button>
        {reviewProfile?.id === person.id && <ProfessionalReviewProfile person={person} onClose={() => setReviewProfile(null)}/>}
        <div className="cw-person-actions">
          <button
            className="cw-secondary"
            disabled={openingChat} onClick={() => openChat(person.id)}
          >
            <MessageCircle size={17} /> Message
          </button>

          <button
            className="cw-primary"
            disabled={person.unavailable}
            onClick={() => openBooking(person)}
          >
            Book now
          </button>
        </div>
      </article>
    );
  }

  function renderServices() {
    return (
      <>
        <div className="cw-section">
          <div className="cw-section-heading">
            <div>
              <h2>Browse service categories</h2>
              <p>Choose the service you need.</p>
            </div>
          </div>

          <div className="cw-category-grid">
            {["All", ...SERVICES].map(service => (
              <button
                key={service}
                className={`cw-category ${category === service ? "active" : ""}`}
                onClick={() => setCategory(service)}
              >
                <Wrench size={21} />
                <span>{service}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="cw-section">
          <div className="cw-section-heading">
            <div>
              <h2>Discover professionals</h2>
              <p>{filteredProfessionals.length} professionals found</p>
            </div>
          </div>

          <div className="cw-toolbar">
            <div className="cw-search-input">
              <Search size={19} />
              <input
                placeholder="Search professionals or services..."
                value={query}
                onChange={event => setQuery(event.target.value)}
              />
            </div>

            <select aria-label="Minimum rating" value={minimumRating} onChange={e => setMinimumRating(Number(e.target.value))}><option value={0}>All ratings</option><option value={3}>3 stars &amp; above</option><option value={4}>4 stars &amp; above</option><option value={5}>5 stars</option></select>
            <select value={sort} onChange={event => setSort(event.target.value)}>
              <option value="recommended">Recommended</option>
              <option value="rating">Highest rated</option>
              
            </select>
          </div>

          <div className="cw-info">
            {discoveryError || (discoveryLoading ? "Loading professionals..." : "Registered professionals. Prices are not yet listed; booking requests are sent to professionals; private messaging is available.")}
          </div>

          {filteredProfessionals.length ? (
            <ProfessionalPagination key={JSON.stringify([category, query, minimumRating, sort])} people={filteredProfessionals} renderProfessional={renderProfessional} />
          ) : (
            <EmptyState icon={Search} title="No professionals found"
              description="Try another search or service category." />
          )}
        </div>
      </>
    );
  }

  function renderRequests() {
    const visible = requests.filter(item =>
      statusFilter === "All" ||
      (statusFilter === "Active" &&
        !["Cancelled", "Completed"].includes(item.status)) ||
      item.status === statusFilter
    );

    const categories = new Set(activeRequests.map(item => item.category));
    const recommended = [...PROFESSIONALS].filter(p => !p.unavailable).sort((a,b) => Number(categories.has(b.category))-Number(categories.has(a.category))).slice(0,6);
    return (
      <>
        <div className="cw-stats-grid">
          <StatCard icon={ClipboardList} label="Total requests"
            value={requests.length} detail="All service requests" />
          <StatCard icon={Clock3} label="Active requests"
            value={activeRequests.length} detail="Currently active" />
          <StatCard icon={CheckCircle2} label="Completed"
            value={requests.filter(item => item.status === "Completed").length}
            detail="Completed requests" />
        </div>

        <div className="cw-section">
          <div className="cw-section-heading">
            <div>
              <h2>Service requests</h2>
              <p>Manage all your service requirements.</p>
            </div>
            <button className="cw-primary" onClick={() => setModal("request")}>
              <Plus size={18} /> New request
            </button>
          </div>

          <div className="cw-tabs">
            {["All", "Active", "Completed", "Cancelled"].map(status => (
              <button key={status}
                className={statusFilter === status ? "active" : ""}
                onClick={() => setStatusFilter(status)}>
                {status}
              </button>
            ))}
          </div>

          {requestApi.error && <div className="cw-info" role="alert">{requestApi.error} <button className="cw-secondary" onClick={requestApi.refresh}>Retry</button></div>}
          {requestApi.loading ? <p role="status">Loading requests...</p> : visible.length ? visible.map(item => (
            <article className="cw-record" key={item.id}>
              <div className="cw-record-icon"><ClipboardList size={23} /></div>
              <div className="cw-record-content">
                <h3>{item.title}</h3>
                <p>{item.category} · {item.location}</p>
                <p>{item.description}</p>
                <small>
                  Budget: {item.budget == null ? "Not specified" : `₹${item.budget}`} · Date: {item.date || "Flexible"}
                </small>
              </div>
              <div className="cw-record-actions">
                <span className={`cw-status ${item.status === "Cancelled" ? "cancelled" : ""}`}>
                  {item.status}
                </span>
                <button className="cw-secondary" disabled={reviewBusy} onClick={()=>{setReview(null);viewApplications(item.id);}}>View applications ({item.applicationCount ?? "—"})</button>
                {item.status === "Open" && (
                  <button className="cw-danger" disabled={requestApi.busy} onClick={() => cancelRequest(item.id)}>
                    Cancel request
                  </button>
                )}
              </div>
            </article>
          )) : requestApi.error ? null : (
            <EmptyState icon={ClipboardList} title="No service requests"
              description="Your service requests will appear here."
              action="Create a request" onAction={() => setModal("request")} />
          )}
        </div>
        {reviewOpen && <ApplicationReviewModal busy={reviewBusy||openingChat} onClose={closeReview}>
        {confirmApplication && <div className="sl-confirm" role="group" aria-label="Confirm application decision"><h3>{confirmApplication.decision==="accept"?"Confirm booking":"Reject application"}</h3><p>{confirmApplication.decision==="accept"?`Agree to ₹${confirmApplication.a.price.toLocaleString("en-IN")} for this service? No payment is collected now.`:"Reject this professional’s application?"}</p><div><button onClick={()=>setConfirmApplication(null)}>Go back</button><button className="cw-primary" onClick={()=>decideApplication(confirmApplication.a,confirmApplication.decision)}>Confirm</button></div></div>}
        {reviewError && <p className="sl-review-error" role="alert">{reviewError}</p>}
        {reviewBusy && <p role="status">Loading applications…</p>}
        {review && <section className="cw-section" aria-label="Application review">
          <div className="cw-section-heading"><div><h2>Applications · {review.request.title}</h2><p>Budget: {review.request.budget==null?"Not specified":`₹${review.request.budget.toLocaleString("en-IN")}`} · {review.request.status}</p></div><button className="cw-secondary" disabled={reviewBusy} onClick={()=>viewApplications(review.request.id)}>Refresh</button></div>
          {!review.applications.length && <p>No applications yet.</p>}
          {review.applications.map(a=><article className="cw-record" key={a.id}>
            <div className="cw-record-icon">{a.professional?.profilePhoto?<img src={a.professional.profilePhoto} alt="" style={{width:44,height:44,borderRadius:"50%",objectFit:"cover"}}/>:<ClipboardList size={23}/>}</div>
            <div className="cw-record-content"><h3>{a.professional?.name||"Professional unavailable"}</h3><p>{a.professional?.profession} · {a.professional?.experienceBand||"Experience not specified"}</p><p>{a.professional?.totalReviews?`${a.professional.rating}/5 (${a.professional.totalReviews} reviews)`:"No reviews yet"}</p><h3>₹{a.price.toLocaleString("en-IN")}</h3>{review.request.budget!=null&&a.price>review.request.budget&&<p style={{color:"#a15c00"}}>Above budget by ₹{(a.price-review.request.budget).toLocaleString("en-IN")}</p>}<p>{a.message}</p><small>Availability: {a.availability}</small></div>
            <div className="cw-record-actions"><span className="cw-status">{a.status}</span>{a.professional&&<button className="cw-secondary" disabled={openingChat} onClick={()=>openChat(a.professional.id)}>Message</button>}{review.request.status==="Open"&&a.status==="Submitted"&&<><button className="cw-primary" disabled={reviewBusy||!a.professional} onClick={()=>setConfirmApplication({a,decision:"accept"})}>Accept</button><button className="cw-danger" disabled={reviewBusy} onClick={()=>setConfirmApplication({a,decision:"reject"})}>Reject</button></>}{review.request.status==="Selected"&&a.status==="Accepted"&&<button className="cw-primary" disabled={reviewBusy} onClick={()=>setConfirmApplication({a,decision:"accept"})}>Ensure booking exists</button>}</div>
          </article>)}
        </section>}
        </ApplicationReviewModal>}
        <div className="cw-section">
          <div className="cw-section-heading"><div><h2>Recommended professionals</h2><p>Available professionals, prioritising your active request categories.</p></div><button className="cw-secondary" onClick={()=>go("services")}>Explore all <ArrowRight size={16}/></button></div>
          {discoveryError ? <p role="alert">{discoveryError}</p> : discoveryLoading ? <p>Loading professionals...</p> : recommended.length ? <div className="cw-professional-grid">{recommended.map(renderProfessional)}</div> : <EmptyState icon={Search} title="No available professionals" description="Explore services again later."/>}
        </div>
      </>
    );
  }

  function renderBookings() {
    const visible = bookings.filter(item =>
      statusFilter === "All" ||
      (statusFilter === "Active" &&
        ["Pending", "Quoted", "Accepted"].includes(item.status)) ||
      item.status === statusFilter
    );

    return (
      <>
        <div className="cw-stats-grid">
          <StatCard icon={CalendarDays} label="Total bookings"
            value={bookings.length} detail="All appointments" />
          <StatCard icon={Clock3} label="Active bookings"
            value={activeBookings.length} detail="Pending or active" />
          <StatCard icon={CheckCircle2} label="Completed services"
            value={bookings.filter(item => item.status === "Completed").length}
            detail="Successfully completed" />
        </div>

        <div className="cw-section">
          <div className="cw-section-heading">
            <div>
              <h2>Booking history</h2>
              <p>Track and manage your appointments.</p>
            </div>
            <button className="cw-primary" onClick={() => go("services")}>
              <Plus size={18} /> Book a service
            </button>
          </div>

          <div className="cw-tabs">
            {["All", "Active", "Quoted", "Completed", "Cancelled", "Rejected"].map(status => (
              <button key={status}
                className={statusFilter === status ? "active" : ""}
                onClick={() => setStatusFilter(status)}>
                {status}
              </button>
            ))}
          </div>

          {bookingReviews.error && <div className="cw-info" role="alert">Reviews: {bookingReviews.error} <button className="cw-secondary" onClick={bookingReviews.refresh}>Retry</button></div>}
          {bookingError && <div className="cw-info" role="alert">{bookingError} <button className="cw-secondary" onClick={refreshBookings}>Retry</button></div>}
          {bookingLoading ? <p role="status">Loading bookings...</p> : visible.length ? visible.map(item => (
            <article className="cw-record" key={item.id}>
              <div className="cw-record-icon"><CalendarDays size={24} /></div>
              <div className="cw-record-content">
                <h3>{item.service}</h3>
                <p>{item.professional}</p>
                <small>{item.date} · {formatBookingPrice(item.price ?? item.quotedPrice)}</small><small className="sln-booking-time">{bookingActivityTime(item)}</small>
                {item.note && <p>{item.note}</p>}
                 {item.status === "Quoted" && <p>Awaiting your approval</p>}
                 {item.quotationNote && <p style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>Quotation: {item.quotationNote}</p>}
              </div>
              <div className="cw-record-actions">
                <span className="cw-status" style={getBookingStatusColor(item.status)}>
                  {item.status}
                </span>
                <button className="cw-secondary" disabled={openingChat} onClick={() => openChat(item.professionalId)}><MessageCircle size={16}/> Message</button>
                {item.status === "Completed" && Number.isSafeInteger(item.price) && item.price > 0 && <BookingPayment booking={item}/>}
                {item.status === "Completed" && bookingReviews.ready && <BookingReview booking={item} reviews={bookingReviews.reviews} onSaved={bookingReviews.onSaved}/>}
                {item.status === "Quoted" && (
                    <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:8}}>
                      <button className="cw-primary" disabled={bookingBusy} onClick={() => decideQuotation(item, "approve")}>Approve quotation</button>
                      <button className="cw-danger" disabled={bookingBusy} onClick={() => decideQuotation(item, "reject")}>Reject quotation</button>
                    </div>
                  )}
                {["Pending", "Quoted", "Accepted"].includes(item.status) && (
                  <button className="cw-danger" disabled={bookingBusy} onClick={() => cancelBooking(item.id)}>
                    Cancel booking
                  </button>
                )}
              </div>
            </article>
          )) : bookingError ? null : (
            <EmptyState icon={CalendarDays} title="No bookings found"
              description="Book a professional to get started."
              action="Explore services" onAction={() => go("services")} />
          )}
        </div>
      </>
    );
  }

  function renderMessages() {
    return <PremiumMessenger messaging={messaging} userId={user.id} chatId={chatId} role="customer"
      onSelect={id => navigate(id ? `/customer/messages?conversation=${encodeURIComponent(id)}` : "/customer/messages")}
      onBrowse={() => go("services")} onBookings={() => go("bookings")}
      people={PROFESSIONALS} onOpen={openChat} opening={openingChat}/>;
  }

  function renderSaved() {
    const favourites = PROFESSIONALS.filter(person => saved.includes(person.id));

    return (
      <div className="cw-section">
        <div className="cw-section-heading">
          <div>
            <h2>Your favourite professionals</h2>
            <p>{favourites.length} saved professionals</p>
          </div>
          <button className="cw-secondary" onClick={() => go("services")}>
            Explore more <ArrowRight size={16} />
          </button>
        </div>

        {favourites.length ? (
          <ProfessionalPagination people={favourites} renderProfessional={renderProfessional} />
        ) : (
          <EmptyState icon={Heart} title="No saved professionals yet"
            description="Save professionals you like for quick access later."
            action="Discover professionals" onAction={() => go("services")} />
        )}
      </div>
    );
  }

  function renderPayments() { return <PaymentHistory bookings={bookings}/>; }

  function renderAIChat() {
    return (
      <>
        <div className="cw-ai-messages">
          {aiMessages.map((message, index) => (
            <div key={index} className={`cw-ai-message ${message.role}`}>
              {message.role === "assistant" && (
                <div className="cw-ai-avatar"><Bot size={18} /></div>
              )}
              <div className="cw-ai-bubble">{message.content}</div>
            </div>
          ))}

          {aiLoading && <p className="cw-typing">SkillLink AI is thinking...</p>}
        </div>

        <div className="cw-ai-suggestions">
          {["Find an electrician", "I have a water leak", "AC repair", "How to book?"].map(text => (
            <button key={text} disabled={aiLoading} onClick={() => sendAI(text)}>
              {text}
            </button>
          ))}
        </div>

        <form className="cw-chat-form" onSubmit={event => {
          event.preventDefault();
          sendAI();
        }}>
          <input placeholder="Ask SkillLink AI..."
            value={aiInput} onChange={event => setAiInput(event.target.value)} />
          <button className="cw-primary" disabled={aiLoading || !aiInput.trim()}>
            <Send size={18} />
          </button>
        </form>
      </>
    );
  }

  function renderAI() {
    return (
      <>
        <div className="cw-ai-intro">
          <div className="cw-ai-intro-icon"><Sparkles size={32} /></div>
          <div>
            <h2>How can we help you today?</h2>
            <p>Discover services, get recommendations and understand your service requirements.</p>
          </div>
        </div>

        <div className="cw-section cw-ai-page">
          <div className="cw-section-heading">
            <div>
              <h2>Chat with SkillLink AI</h2>
              <p>Your personal service assistant</p>
            </div>
            
          </div>
          <SkillLinkAI role="customer" />
        </div>
      </>
    );
  }

  function renderSettings() {
    const options = [
      { key: "bookingUpdates", title: "Booking updates",
        description: "Receive updates about your appointments." },
      { key: "emailNotifications", title: "Email notifications",
        description: "Manage your email notification preference." },
      { key: "offers", title: "Offers and promotions",
        description: "Receive promotional offers and announcements." },
      { key: "recommendations", title: "Personalised recommendations",
        description: "Allow personalised service suggestions." }
    ];

    return (
      <>
        <div className="cw-section">
          <h2>Account settings</h2>
          <div className="cw-setting-row">
            <div className="cw-small-avatar"><UserRound size={21} /></div>
            <div className="cw-setting-text">
              <h3>Personal information</h3>
              <p>Manage your name, contact details and profile.</p>
            </div>
            <button className="cw-secondary" onClick={() => go("profile")}>
              Edit profile <ChevronRight size={16} />
            </button>
          </div>

          <div className="cw-setting-row">
            <div className="cw-small-avatar"><MapPin size={21} /></div>
            <div className="cw-setting-text">
              <h3>Saved addresses</h3>
              <p>Manage your service locations.</p>
            </div>
            <button className="cw-secondary" onClick={() => go("profile")}>
              Manage <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="cw-section">
          <h2>Notification preferences</h2>
          {options.map(option => (
            <div className="cw-setting-row" key={option.key}>
              <div className="cw-setting-text">
                <h3>{option.title}</h3>
                <p>{option.description}</p>
              </div>
              <button
                role="switch"
                aria-label={option.title}
                aria-checked={Boolean(preferences[option.key])}
                className={`cw-switch ${preferences[option.key] ? "active" : ""}`}
                onClick={() => setPreferences(previous => ({
                  ...previous, [option.key]: !previous[option.key]
                }))}
              >
                <span />
              </button>
            </div>
          ))}
          <div className="cw-info">Preferences are saved locally. Notification delivery requires backend integration.</div>
        </div>

        <div className="cw-section">
          <h2>Privacy and security</h2>
          <div className="cw-setting-row">
            <ShieldCheck size={25} color="#087f75" />
            <div className="cw-setting-text">
              <h3>Account security</h3>
              <p>Password management and secure authentication require backend integration.</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  function renderSupport() {
    return (
      <>
        <div className="cw-support-grid">
          <div className="cw-section">
            <div className="cw-stat-icon"><HelpCircle size={25} /></div>
            <h2>Frequently asked questions</h2>
            <p className="cw-muted">Find quick answers to common questions.</p>

            <div className="cw-faq-list">
              {FAQS.map((faq, index) => (
                <div className="cw-faq" key={index}>
                  <button onClick={() => setOpenFAQ(openFAQ === index ? null : index)}>
                    {faq.question}
                    <ChevronRight size={18}
                      className={openFAQ === index ? "cw-rotated" : ""} />
                  </button>
                  {openFAQ === index && <p>{faq.answer}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="cw-section">
            <div className="cw-stat-icon"><Headphones size={25} /></div>
            <h2>Contact support</h2>
            <p className="cw-muted">Tell us about your issue.</p>

            <form className="cw-form" onSubmit={submitTicket}>
              <label>Subject
                <input required value={ticketSubject}
                  placeholder="Enter your issue"
                  onChange={event => setTicketSubject(event.target.value)} />
              </label>

              <label>Description
                <textarea required rows={5} value={ticketDescription}
                  placeholder="Describe your issue..."
                  onChange={event => setTicketDescription(event.target.value)} />
              </label>

              <button className="cw-primary"><Send size={17} /> Create support ticket</button>
              <small className="cw-muted">Tickets are stored locally in this version.</small>
            </form>
          </div>
        </div>

        <div className="cw-section">
          <h2>My support tickets</h2>
          {tickets.length ? tickets.map(ticket => (
            <div className="cw-record" key={ticket.id}>
              <div className="cw-record-icon"><Headphones size={22} /></div>
              <div className="cw-record-content">
                <h3>{ticket.subject}</h3>
                <p>{ticket.description}</p>
                <small>{ticket.date}</small>
              </div>
              <span className="cw-status">{ticket.status}</span>
            </div>
          )) : (
            <EmptyState icon={Headphones} title="No support tickets"
              description="Your support requests will appear here." />
          )}
        </div>
      </>
    );
  }

  function renderSearch() {
    const searchText = query.toLowerCase().trim();

    const pages = [
      ...NAVIGATION,
      { label: "My profile", path: "profile", icon: UserRound }
    ].filter(item => item.label.toLowerCase().includes(searchText));

    const people = PROFESSIONALS.filter(person =>
      `${person.name} ${person.category} ${person.distance} ${person.skills.join(" ")}`.toLowerCase().includes(searchText)
    );

    return (
      <>
        <div className="cw-section">
          <div className="cw-search-input cw-large-search">
            <Search size={24} />
            <input autoFocus placeholder="Search anything in SkillLink..."
              value={query} onChange={event => setQuery(event.target.value)} />
          </div>

          <h2>Workspace pages</h2>

          {pages.length ? pages.map(item => (
            <button className="cw-search-result" key={item.path}
              onClick={() => go(item.path)}>
              <item.icon size={21} />
              <span>{item.label}</span>
              <ChevronRight size={18} />
            </button>
          )) : <p className="cw-muted">No matching pages.</p>}
        </div>

        <div className="cw-section">
          <h2>Matching professionals</h2>
          {people.length ? (
            <div className="cw-professional-grid">{people.map(renderProfessional)}</div>
          ) : (
            <EmptyState icon={Search} title="No results"
              description="Try a different professional name or service." />
          )}
        </div>
      </>
    );
  }

  function renderContent() {
    switch (section) {
      case "services": return renderServices();
      case "requests": return renderRequests();
      case "bookings": return renderBookings();
      case "notifications": return <NotificationCenter role="customer"/>;
      case "messages": return renderMessages();
      case "saved": return renderSaved();
      case "payments": return renderPayments();
      case "ai": return renderAI();
      case "settings": return renderSettings();
      case "support": return renderSupport();
      case "search": return renderSearch();
      default:
        return <EmptyState icon={Compass} title="Page not found"
          description="Return to your customer dashboard."
          action="Go to dashboard" onAction={() => go("dashboard")} />;
    }
  }

  return (
    <div className="customer-workspace">
      {mobileOpen && (
        <div className="cw-mobile-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`cw-sidebar ${mobileOpen ? "open" : ""}`}>
        <button className="cw-brand" onClick={() => go("dashboard")}>
          <div className="cw-logo"><Zap size={27} /></div>
          <div>
            <strong>SkillLink</strong>
            <small>CUSTOMER</small>
          </div>
        </button>

        <div className="cw-nav-label">WORKSPACE</div>

        <nav className="cw-navigation">
          {NAVIGATION.map(item => (
            <button
              key={item.path}
              className={`cw-nav-item ${section === item.path ? "active" : ""}`}
              onClick={() => go(item.path)}
            >
              <item.icon size={21} />
              <span>{item.label}</span>{item.path === "notifications" && <NotificationCount/>}{item.path === "messages" && messaging.totalUnreadCount > 0 && <small>{messaging.totalUnreadCount}</small>}
            </button>
          ))}
        </nav>

        <div className="cw-sidebar-spacer" />

        <button type="button" className="sl-static-logout" onClick={logout} disabled={loggingOut}><LogOut size={19}/><span>{loggingOut ? "Logging out..." : "Logout"}</span></button>

        <button className="cw-account" onClick={() => go("profile")}>
          <div className="cw-account-avatar">
            {profile.photo ? <img src={profile.photo} alt="Profile" /> : initials}
          </div>
          <div className="cw-account-info">
            <strong>{customerName}</strong>
            <small>View my profile</small>
          </div>
          <ChevronRight size={18} />
        </button>

        <footer className="cw-sidebar-footer">
          <p>© 2026 SkillLink</p>
          <span>Designed & Developed by</span>
          <strong>Team TheCore</strong>
          <span>All rights reserved.</span>
        </footer>
      </aside>

      <div className="cw-main">
        <header className="cw-topbar">
          <div className="cw-breadcrumb">
            <button className="cw-icon-button cw-mobile-menu"
              aria-label="Open menu" onClick={() => setMobileOpen(true)}>
              <Menu size={23} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={16} />
            <strong>{page?.title || "Page not found"}</strong>
          </div>

          <div className="cw-top-actions">
            <button className="cw-icon-button" aria-label="Search"
              onClick={() => go("search")}>
              <Search size={23} />
            </button>

            <NotificationBell role="customer" />
            <button className="cw-top-profile" onClick={() => go("profile")}>
              <div className="cw-small-avatar">
                {profile.photo ? <img src={profile.photo} alt="Profile" /> : initials}
              </div>
              <strong>{customerName}</strong>
            </button>
          </div>
        </header>

        <main className="cw-content">
          <button className="cw-back" onClick={() => go("dashboard")}>
            <ArrowLeft size={18} /> Back to dashboard
          </button>

          {section !== "messages" && <section className="cw-hero">
            <span>SKILLLINK CUSTOMER WORKSPACE</span>
            <h1>{page?.title || "Page not found"}</h1>
            <p>{page?.description || "Explore your customer workspace."}</p>
          </section>}

          <div className="cw-page-content">{renderContent()}</div>

          <footer className="cw-main-footer">
            <span>© 2026 SkillLink. All rights reserved.</span>
            <span>Designed & Developed by <strong>Team TheCore</strong></span>
          </footer>
        </main>
      </div>

      {notice && (
        <div className="cw-toast">
          <CheckCircle2 size={21} />
          {notice}
          <button onClick={() => setNotice("")}><X size={17} /></button>
        </div>
      )}

      {modal && (
        <div className="cw-modal-overlay" onClick={() => setModal(null)}>
          <div className="cw-modal" role="dialog" aria-modal="true"
            onClick={event => event.stopPropagation()}>
            <div className="cw-section-heading">
              <h2>{modal === "booking" ? "Book a professional" : "Create service request"}</h2>
              <button className="cw-icon-button" onClick={() => setModal(null)}>
                <X size={21} />
              </button>
            </div>

            {modal === "booking" ? (
              <form className="cw-form" onSubmit={createBooking}>
                <div className="cw-info">
                  {selectedProfessional?.name} · {selectedProfessional?.category}
                  · Pricing {selectedProfessional?.price == null ? "Quote required" : `₹${selectedProfessional.price}`}
                </div>
                <label>Preferred date
                  <input required type="date" min={minDate} value={bookingDate}
                    onChange={event => setBookingDate(event.target.value)} />
                </label>
                <label>Additional requirements
                  <textarea required maxLength={2000} rows={4} value={bookingNote}
                    onChange={event => setBookingNote(event.target.value)}
                    placeholder="Describe your service requirements..." />
                </label>
                <button className="cw-primary" disabled={bookingBusy}>{bookingBusy ? "Sending..." : "Send booking request"}</button>
                <small className="cw-muted">Your booking request will be sent to the selected professional. Pricing requires a quotation.</small>
              </form>
            ) : (
              <form className="cw-form" onSubmit={createRequest}>
                <label>Request title
                  <input required value={requestForm.title}
                    placeholder="Example: Kitchen tap repair"
                    onChange={event => setRequestForm({ ...requestForm, title: event.target.value })} />
                </label>
                <label>Service category
                  <select required value={requestForm.category}
                    onChange={event => setRequestForm({ ...requestForm, category: event.target.value })}>
                    <option value="">Select a category</option>
                    {SERVICES.map(service => <option key={service}>{service}</option>)}
                  </select>
                </label>
                <label>Description
                  <textarea required rows={3} value={requestForm.description}
                    onChange={event => setRequestForm({ ...requestForm, description: event.target.value })} />
                </label>
                <label>Location
                  <input required value={requestForm.location}
                    onChange={event => setRequestForm({ ...requestForm, location: event.target.value })} />
                </label>
                <div className="cw-form-grid">
                  <label>Preferred date
                    <input type="date" min={minDate} value={requestForm.date}
                      onChange={event => setRequestForm({ ...requestForm, date: event.target.value })} />
                  </label>
                  <label>Budget (₹)
                    <input type="number" min="0" value={requestForm.budget}
                      onChange={event => setRequestForm({ ...requestForm, budget: event.target.value })} />
                  </label>
                </div>
                <button className="cw-primary" disabled={requestApi.busy}>{requestApi.busy ? "Saving..." : "Create service request"}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {section !== "ai" && (
        <>
          {aiOpen && (
            <div className="cw-ai-popup">
              <div className="cw-ai-popup-header">
                <div className="cw-ai-avatar"><Bot size={23} /></div>
                <div>
                  <strong>SkillLink AI</strong>
                  <small>Your personal service assistant</small>
                </div>
                <button onClick={() => setAiOpen(false)} aria-label="Close AI">
                  <X size={22} />
                </button>
              </div>
              <SkillLinkAI role="customer" compact />
              <button className="cw-ai-full" onClick={() => {
                setAiOpen(false);
                go("ai");
              }}>
                Open full AI workspace <ArrowRight size={15} />
              </button>
            </div>
          )}

          <button className="cw-floating-ai"
            aria-label="Toggle SkillLink AI"
            onClick={() => setAiOpen(!aiOpen)}>
            {aiOpen ? <X size={28} /> : <Bot size={29} />}
          </button>
        </>
      )}
    </div>
  );
}
