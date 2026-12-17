import { useSession } from "../auth/SessionContext";
import { useProfessionals } from "./useProfessionals";
import { useBookings, formatBookingPrice } from "../auth/useBookings";
import { createConversation } from "../auth/useMessages";
import { authRequest } from "../auth/authApi";
import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Camera,
  Pencil,
  MapPin,
  Mail,
  Phone,
  UserRound,
  CalendarDays,
  ShieldCheck,
  CheckCircle2,
  BriefcaseBusiness,
  Heart,
  Star,
  Plus,
  Trash2,
  X,
  Bell,
  LockKeyhole,
  Settings,
  Bot,
  Send,
  Sparkles,
  Home,
  Building2,
  ChevronRight,
  Clock3,
  ImagePlus,
  Save,
  Check,
  MessageCircle,
  Users,
  IndianRupee,
  Search,
  ArrowUpRight,
  Zap,
} from "lucide-react";

import "./CustomerProfile.css";

const defaultProfile = {
  name: "SkillLink Customer",
  email: "",
  phone: "",
  location: "",
  gender: "",
  dob: "",
  about: "",
  photo: "",
  cover: "",
  categories: [],
  addresses: [],
  notifications: {
    bookings: true,
    messages: true,
    offers: false,
    reminders: true,
  },
};

const serviceCategories = [
  "Electrician",
  "Plumbing",
  "Carpentry",
  "Home Cleaning",
  "AC Repair",
  "Painting",
  "Appliance Repair",
  "Web Development",
  "Gardening",
  "Home Maintenance",
  "Photography",
  "Beauty & Wellness",
];


function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function readArray(key) {
  const value = readStorage(key, []);
  return Array.isArray(value) ? value : [];
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="cp-empty">
      <div className="cp-empty-icon">
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

function CustomerProfileContent({ user }) {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(() => fromUser(user));
  const savingRef = useRef(false);
  async function persist(changes) {
    if (savingRef.current) { setToast("Please wait for the current save."); return false; }
    savingRef.current = true;
    try {
      const patch = {};
      for (const [key,value] of Object.entries(changes)) {
        if (key === "email") continue;
        patch[key === "photo" ? "profilePhoto" : key === "available" ? "availability" : key === "experience" ? "experienceBand" : key] = key === "available" ? (value ? "available" : "unavailable") : value;
      }
      const data = await authRequest("/profile", patch);
      setProfile(fromUser(data.user));
      setToast("Profile saved successfully.");
      return true;
    } catch (error) { setToast(error.message); return false; }
    finally { savingRef.current = false; }
  }

  const [draft, setDraft] = useState(profile);
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");
  const [activeTab, setActiveTab] = useState("Overview");

  const { professionals: discovered, loading: discoveryLoading, error: discoveryError } = useProfessionals();
  const professionals = discovered.map(p => ({...p, photo:p.profilePhoto, color:"#087f75", location:p.location || "", skills:p.skills || []}));
  const { bookings, loading: bookingLoading, error: bookingError, busy: bookingBusy, addBooking, changeStatus } = useBookings();
  const [openingChat, setOpeningChat] = useState(false);
  async function messageProfessional(person) {
    if (openingChat) return;
    setOpeningChat(true);
    try { const { conversation } = await createConversation(person.id); navigate(`/customer/messages?conversation=${encodeURIComponent(conversation.id)}`); }
    catch(error) { setToast(error.message || "Unable to open conversation."); }
    finally { setOpeningChat(false); }
  }

  const [savedProfessionals, setSavedProfessionals] =
    useState(() => readArray(`skilllinkSavedProfessionals:${user.id}`).filter(p => /^[a-f0-9]{24}$/i.test(p.id)));

  const [selectedProfessional, setSelectedProfessional] =
    useState(null);

  const [professionalSearch, setProfessionalSearch] =
    useState("");

  const [showAllProfessionals, setShowAllProfessionals] =
    useState(false);

  const [availableOnly, setAvailableOnly] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    date: "",
    time: "",
    address: "",
    description: "",
  });

  const [address, setAddress] = useState({
    type: "Home",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [aiOpen, setAiOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your SkillLink AI assistant. I can help you discover professionals, choose services and understand your bookings. How can I help you today?",
    },
  ]);

  const photoRef = useRef(null);
  const coverRef = useRef(null);
  const chatEndRef = useRef(null);
  const contentRef = useRef(null);
  const recommendationsRef = useRef(null);

  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, "0")}-${String(today.getDate()).padStart(
    2,
    "0"
  )}`;

  /* LOCAL STORAGE */

  useEffect(() => {
    try {
      localStorage.setItem(
        `skilllinkSavedProfessionals:${user.id}`,
        JSON.stringify(savedProfessionals)
      );
    } catch {
      setToast("Unable to save favourites.");
    }
  }, [savedProfessionals]);


  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => setToast(""), 3500);

    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (aiOpen) {
      chatEndRef.current?.scrollIntoView({
        behavior: "smooth",
      });
    }
  }, [messages, aiOpen, aiLoading]);

  useEffect(() => {
    if (!modal) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleEscape = (event) => {
      if (event.key === "Escape") setModal("");
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [modal]);

  /* PROFILE CALCULATIONS */

  const completedBookings = bookings.filter(
    (booking) =>
      String(booking.status).toLowerCase() === "completed"
  );

  const completionFields = [
    profile.name !== defaultProfile.name && profile.name,
    profile.email,
    profile.phone,
    profile.location,
    profile.photo,
    profile.about,
    profile.categories.length > 0,
    profile.addresses.length > 0,
  ];

  const completion = Math.round(
    (completionFields.filter(Boolean).length /
      completionFields.length) *
      100
  );

  const initials = String(profile.name || "SkillLink Customer")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  /* PERSONALISED RECOMMENDATIONS */

  const getMatchScore = (person) => {
    let score = Number(person.rating) || 0;

    if (profile.categories.includes(person.category)) {
      score += 10;
    }

    const location = profile.location.trim().toLowerCase();

    if (
      location && person.location &&
      (person.location.toLowerCase().includes(location) ||
        location.includes(person.location.toLowerCase()))
    ) {
      score += 5;
    }

    if (person.available) score += 2;

    return score;
  };

  const recommendedProfessionals = [...professionals]
    .filter((person) => {
      const search = professionalSearch.toLowerCase().trim();

      const matchesSearch = [
        person.name,
        person.profession,
        person.category,
        person.location,
        ...person.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);

      return (
        matchesSearch &&
        (!availableOnly || person.available)
      );
    })
    .sort((a, b) => getMatchScore(b) - getMatchScore(a));

  const visibleProfessionals =
    showAllProfessionals || professionalSearch
      ? recommendedProfessionals
      : recommendedProfessionals.slice(0, 3);

  const isSaved = (id) =>
    savedProfessionals.some((person) => person.id === id);

  const toggleProfessional = (person) => {
    const alreadySaved = isSaved(person.id);

    setSavedProfessionals((previous) =>
      alreadySaved
        ? previous.filter((item) => item.id !== person.id)
        : [...previous, person]
    );

    setToast(
      alreadySaved
        ? "Professional removed from favourites."
        : "Professional saved to favourites."
    );
  };

  const viewProfessional = (person) => {
    setSelectedProfessional(person);
    setModal("professional");
  };

  /* PROFILE FUNCTIONS */

  const updateProfile = (key, value) => persist({ [key]: value });

  const openEdit = () => {
    setDraft({ ...profile });
    setModal("edit");
  };

  const changeTab = (tab) => {
    setActiveTab(tab);

    requestAnimationFrame(() => {
      contentRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const openRecommendations = () => {
    setActiveTab("Overview");

    requestAnimationFrame(() => {
      recommendationsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    if (!draft.name.trim()) {
      setToast("Please enter your full name.");
      return;
    }

    if (await persist(draft)) setModal("");
  };

  const uploadImage = (event, field) => {
    const file = event.target.files?.[0];

    if (!file) return;

    event.target.value = "";

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setToast("Please select a valid image.");
      return;
    }

    if (file.size > 500 * 1024) {
      setToast("Please select an image smaller than 500 KB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      if (!await updateProfile(field, reader.result)) return;

      setToast(
        field === "photo"
          ? "Profile photo updated."
          : "Cover image updated."
      );
    };

    reader.onerror = () => {
      setToast("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  const toggleCategory = (category) => {
    persist({categories: profile.categories.includes(category) ? profile.categories.filter(item => item !== category) : [...profile.categories, category]});
  };

  /* ADDRESS MANAGEMENT */

  const addAddress = async (event) => {
    event.preventDefault();

    if (!/^\d{6}$/.test(address.pincode)) {
      setToast("Please enter a valid 6-digit PIN code.");
      return;
    }

    if (!await persist({addresses: [...profile.addresses, {...address, id: Date.now()}]})) return;

    setAddress({
      type: "Home",
      street: "",
      city: "",
      state: "",
      pincode: "",
    });

    setModal("");
    setToast("Address added successfully.");
  };

  const removeAddress = (id) => {
    if (!window.confirm("Remove this saved address?")) return;

    persist({addresses: profile.addresses.filter(item => item.id !== id)});
  };

  /* BOOKING MANAGEMENT */

  const openBooking = (person) => {
    if (!person.available) {
      setToast("This professional is currently unavailable.");
      return;
    }

    if (
      !profile.name.trim() ||
      profile.name === defaultProfile.name ||
      !profile.phone.trim()
    ) {
      setToast("Please add your name and phone number first.");
      openEdit();
      return;
    }

    const firstAddress = profile.addresses[0];

    setSelectedProfessional(person);

    setBookingForm({
      date: "",
      time: "",
      address: firstAddress
        ? `${firstAddress.street}, ${firstAddress.city}, ${firstAddress.state} - ${firstAddress.pincode}`
        : "",
      description: "",
    });

    setModal("booking");
  };

  const submitBooking = async (event) => {
    event.preventDefault();

    if (!selectedProfessional?.available) {
      setToast("Professional unavailable.");
      return;
    }

    const bookingDate = new Date(
      `${bookingForm.date}T${bookingForm.time}`
    );

    if (
      Number.isNaN(bookingDate.getTime()) ||
      bookingDate <= new Date()
    ) {
      setToast("Please choose a future date and time.");
      return;
    }

    if (!bookingForm.address.trim()) {
      setToast("Please enter your service address.");
      return;
    }

    if (bookingBusy) return;
    try {
      await addBooking({professionalId:selectedProfessional.id, date:bookingForm.date, note:`${bookingForm.description.trim() || "Service requested"} | Preferred time: ${bookingForm.time} | Service address: ${bookingForm.address.trim()}`});
      setModal("");
      changeTab("Service History");
      setToast("Booking request submitted successfully.");
    } catch(error) { setToast(error.message || "Unable to submit booking."); }
  };

  const cancelBooking = async (id) => {
    if (bookingBusy || !window.confirm("Cancel this booking request?")) return;
    try { await changeStatus(id, "Cancelled"); setToast("Booking cancelled."); }
    catch(error) { setToast(error.message || "Unable to cancel booking."); }
  };

  /* NOTIFICATION SETTINGS */

  const toggleNotification = (key) => {
    persist({notifications: {...profile.notifications, [key]: !profile.notifications[key]}});
  };

  /* SKILLLINK AI */

  const sendAI = async (question = aiInput) => {
    if (!question.trim() || aiLoading) return;

    const nextMessages = [
      ...messages,
      {
        role: "user",
        content: question.trim(),
      },
    ];

    setMessages(nextMessages);
    setAiInput("");
    setAiLoading(true);

    try {
      const response = await fetch("/api/skilllink-ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: nextMessages,
        }),
      });

      if (!response.ok) {
        throw new Error("AI unavailable");
      }

      const data = await response.json();

      if (!data.message?.content) {
        throw new Error("Invalid response");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.message.content,
        },
      ]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            "I'm unable to connect to the AI service right now. You can still explore recommended professionals and manage your profile. Please try again when the AI server is available.",
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const tabs = [
    "Overview",
    "Addresses",
    "Saved Professionals",
    "Service History",
    "Settings",
  ];

  const renderProfessionalCard = (person) => (
    <article className="cp-recommendation-card" key={person.id}>
      <div className="cp-recommendation-top">
        <div
          className="cp-recommendation-avatar"
          style={{
            background: person.color || "#087f75",
          }}
        >
          {person.photo ? (
            <img src={person.photo} alt={person.name} />
          ) : (
            person.initials ||
            String(person.name || "SL")
              .split(" ")
              .slice(0, 2)
              .map((word) => word[0])
              .join("")
          )}
        </div>

        <div className="cp-recommendation-identity">
          <h3>{person.name}</h3>
          <p>{person.profession}</p>

          <span className="cp-location">
            <MapPin size={13} />
            {person.location || "Location not provided"}
          </span>
        </div>

        <button
          className={`cp-favourite ${
            isSaved(person.id) ? "saved" : ""
          }`}
          aria-label={
            isSaved(person.id)
              ? "Remove from favourites"
              : "Save professional"
          }
          aria-pressed={isSaved(person.id)}
          onClick={() => toggleProfessional(person)}
        >
          <Heart
            size={19}
            fill={isSaved(person.id) ? "currentColor" : "none"}
          />
        </button>
      </div>

      <div className="cp-recommendation-meta">
        <span className="cp-rating">
          <Star size={15} fill="currentColor" />
          <strong>{person.rating || "New"}</strong>
          {person.reviews !== undefined && (
            <small>({person.reviews} reviews)</small>
          )}
        </span>

        <span>
          <BriefcaseBusiness size={14} />
          {person.experience || "Not specified"}
        </span>
      </div>

      <div className="cp-professional-tags">
        {(person.skills || []).slice(0, 3).map((skill) => (
          <span key={skill}>{skill}</span>
        ))}
      </div>

      {profile.categories.includes(person.category) && (
        <div className="cp-match-label">
          <Sparkles size={13} />
          Matches your service preferences
        </div>
      )}

      <div className="cp-recommendation-price">
        <div>
          <small>Service price</small>
          <strong>
            {formatBookingPrice(person.price)}
          </strong>
        </div>

        <span
          className={`cp-availability ${
            person.available ? "available" : "unavailable"
          }`}
        >
          <i />
          {person.available ? "Available" : "Unavailable"}
        </span>
      </div>

      <div className="cp-recommendation-actions">
        <button
          className="cp-secondary"
          onClick={() => viewProfessional(person)}
        >
          View Profile
          <ArrowUpRight size={15} />
        </button>

        <button
          className="cp-primary"
          disabled={!person.available}
          onClick={() => openBooking(person)}
        >
          Book Service
        </button>
        <button className="cp-secondary" disabled={openingChat} onClick={() => messageProfessional(person)}><MessageCircle size={15}/> Message</button>
      </div>
    </article>
  );

  const renderBooking = (booking, index, detailed = false) => (
    <div className="cp-activity" key={booking.id || index}>
      <div className="cp-info-icon">
        <CalendarDays size={20} />
      </div>

      <div className="cp-activity-content">
        <h4>
          {booking.title ||
            booking.service ||
            "Service Booking"}
        </h4>

        {detailed && (
          <p>
            {booking.professional ||
              "Professional not assigned"}
          </p>
        )}

        <p>
          {booking.date || "Date unavailable"}
          {booking.time && ` · ${booking.time}`}
        </p>

        {detailed && booking.price !== undefined && (
          <small>
            {formatBookingPrice(booking.price)}
          </small>
        )}

        {detailed && booking.address && (
          <small>{booking.address}</small>
        )}
      </div>

      <div className="cp-booking-status">
        <span
          className={`cp-status ${
            booking.status === "Cancelled"
              ? "cancelled"
              : ""
          }`}
        >
          {booking.status || "Pending"}
        </span>

        {detailed &&
          ["Pending", "Quoted", "Accepted"].includes(booking.status) && (
            <button
              className="cp-cancel-link"
              onClick={() => cancelBooking(booking.id)}
            >
              Cancel request
            </button>
          )}
      </div>
    </div>
  );

  return (
    <div className="cp-page">
      {/* TOP NAVIGATION */}

      <header className="cp-topbar">
        <div className="cp-topbar-inner">
          <button
            className="cp-back"
            onClick={() => navigate("/customer/dashboard")}
          >
            <ArrowLeft size={20} />
            <span>Back to Dashboard</span>
          </button>

          <div className="cp-brand">
            Skill<span>Link</span>
          </div>

          <button
            className="cp-top-icon"
            aria-label="Account settings"
            onClick={() => changeTab("Settings")}
          >
            <Settings size={21} />
          </button>
        </div>
      </header>

      <main className="cp-container">
        {/* PAGE HEADING */}

        <div className="cp-page-heading">
          <div>
            <div className="cp-eyebrow">
              YOUR PERSONAL SPACE
            </div>

            <h1>My Profile</h1>

            <p>
              Manage your personal information, preferences
              and service activity.
            </p>
          </div>

          <button className="cp-primary" onClick={openEdit}>
            <Pencil size={17} />
            Edit Profile
          </button>
        </div>

        {/* PROFILE HERO */}

        <section className="cp-hero">
          <div
            className="cp-cover"
            style={
              profile.cover
                ? {
                    backgroundImage: `url("${profile.cover}")`,
                  }
                : undefined
            }
          >
            {!profile.cover && (
              <div className="cp-cover-content">
                <span>WELCOME TO SKILLLINK</span>

                <h2>
                  Better services.
                  <br />
                  Better everyday life.
                </h2>

                <p>
                  Connecting you with the right skills.
                </p>
              </div>
            )}

            <div className="cp-cover-actions">
              <button
                onClick={() => coverRef.current?.click()}
              >
                <ImagePlus size={17} />
                Change Cover
              </button>

              {profile.cover && (
                <button
                  aria-label="Remove cover"
                  onClick={() => updateProfile("cover", "")}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>

            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) =>
                uploadImage(event, "cover")
              }
            />
          </div>

          <div className="cp-hero-body">
            <div className="cp-avatar-wrapper">
              <div className="cp-avatar">
                {profile.photo ? (
                  <img
                    src={profile.photo}
                    alt="Customer profile"
                  />
                ) : (
                  <span>{initials || "SL"}</span>
                )}
              </div>

              <button
                className="cp-camera"
                aria-label="Upload profile photo"
                onClick={() => photoRef.current?.click()}
              >
                <Camera size={19} />
              </button>

              <input
                ref={photoRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) =>
                  uploadImage(event, "photo")
                }
              />
            </div>

            <div className="cp-identity">
              <div className="cp-name-row">
                <h2>{profile.name}</h2>

                <span className="cp-member-badge">
                  <UserRound size={14} />
                  Customer
                </span>
              </div>

              <div className="cp-identity-details">
                <span>
                  <MapPin size={16} />
                  {profile.location || "Add your location"}
                </span>

                <span>
                  <Mail size={16} />
                  {profile.email || "Add your email"}
                </span>

                <span>
                  <Phone size={16} />
                  {profile.phone || "Add your phone"}
                </span>
              </div>
            </div>

            <div className="cp-hero-buttons">
              <button
                className="cp-secondary"
                onClick={openEdit}
              >
                <Pencil size={16} />
                Edit Details
              </button>

              {profile.photo && (
                <button
                  className="cp-icon-button"
                  aria-label="Remove profile photo"
                  onClick={() => updateProfile("photo", "")}
                >
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* CUSTOMER STATISTICS */}

        <section className="cp-stats">
          {[
            {
              title: "Total Bookings",
              value: bookings.length,
              icon: CalendarDays,
              color: "teal",
              text: "Your service activity",
              tab: "Service History",
            },
            {
              title: "Completed Services",
              value: completedBookings.length,
              icon: CheckCircle2,
              color: "green",
              text: "Successfully completed",
              tab: "Service History",
            },
            {
              title: "Saved Professionals",
              value: savedProfessionals.length,
              icon: Heart,
              color: "pink",
              text: "Your favourite experts",
              tab: "Saved Professionals",
            },
            {
              title: "Saved Addresses",
              value: profile.addresses.length,
              icon: MapPin,
              color: "blue",
              text: "Quick service locations",
              tab: "Addresses",
            },
          ].map((item) => (
            <button
              className="cp-stat-card"
              key={item.title}
              onClick={() => changeTab(item.tab)}
            >
              <div className={`cp-stat-icon ${item.color}`}>
                <item.icon size={23} />
              </div>

              <p>{item.title}</p>
              <h2>{item.value}</h2>
              <small>{item.text}</small>
            </button>
          ))}
        </section>

        {/* PROFILE TABS */}

        <nav className="cp-tabs" ref={contentRef}>
          {tabs.map((tab) => (
            <button
              key={tab}
              className={activeTab === tab ? "active" : ""}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        <div className="cp-layout">
          <div className="cp-main-content">
            {/* OVERVIEW */}

            {activeTab === "Overview" && (
              <>
                {/* PERSONAL INFORMATION */}

                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>Personal Information</h2>
                      <p>Your basic account details.</p>
                    </div>

                    <button
                      className="cp-text-button"
                      onClick={openEdit}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>
                  </div>

                  <div className="cp-info-grid">
                    {[
                      {
                        label: "Full Name",
                        value: profile.name,
                        icon: UserRound,
                      },
                      {
                        label: "Email Address",
                        value: profile.email,
                        icon: Mail,
                      },
                      {
                        label: "Phone Number",
                        value: profile.phone,
                        icon: Phone,
                      },
                      {
                        label: "Location",
                        value: profile.location,
                        icon: MapPin,
                      },
                      {
                        label: "Date of Birth",
                        value: profile.dob,
                        icon: CalendarDays,
                      },
                      {
                        label: "Gender",
                        value: profile.gender,
                        icon: UserRound,
                      },
                    ].map((item) => (
                      <div
                        className="cp-info-item"
                        key={item.label}
                      >
                        <div className="cp-info-icon">
                          <item.icon size={19} />
                        </div>

                        <div>
                          <span>{item.label}</span>
                          <strong>
                            {item.value || "Not provided"}
                          </strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* ABOUT ME */}

                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>About Me</h2>
                      <p>Tell us a little about yourself.</p>
                    </div>

                    <button
                      className="cp-text-button"
                      onClick={openEdit}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>
                  </div>

                  <p className="cp-about">
                    {profile.about ||
                      "Add a short introduction about yourself, your interests or your service requirements."}
                  </p>
                </section>

                {/* SERVICE PREFERENCES */}

                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>Preferred Services</h2>

                      <p>
                        Choose your interests to receive more
                        relevant professional recommendations.
                      </p>
                    </div>

                    <BriefcaseBusiness size={22} />
                  </div>

                  <div className="cp-category-grid">
                    {serviceCategories.map((category) => (
                      <button
                        key={category}
                        className={`cp-category ${
                          profile.categories.includes(category)
                            ? "selected"
                            : ""
                        }`}
                        aria-pressed={profile.categories.includes(
                          category
                        )}
                        onClick={() =>
                          toggleCategory(category)
                        }
                      >
                        {profile.categories.includes(category) ? (
                          <Check size={15} />
                        ) : (
                          <Plus size={15} />
                        )}

                        {category}
                      </button>
                    ))}
                  </div>
                </section>

                {/* RECOMMENDED PROFESSIONALS */}

                <section
                  className="cp-card cp-recommendations"
                  ref={recommendationsRef}
                >
                  <div className="cp-card-heading">
                    <div>
                      <div className="cp-recommendation-label">
                        <Sparkles size={13} />
                        PERSONALISED FOR YOU
                      </div>

                      <h2>Recommended Professionals</h2>

                      <p>
                        Discover skilled professionals based
                        on your interests and location.
                      </p>
                    </div>

                    <Users size={24} />
                  </div>

                  <div className="cp-recommendation-banner">
                    <div className="cp-banner-icon">
                      <Zap size={23} />
                    </div>

                    <div>
                      <h3>Find the right expert, faster.</h3>

                      <p>
                        Your preferred services help SkillLink
                        personalise your recommendations.
                      </p>
                    </div>
                  </div>

                  <div className="cp-professional-filters">
                    <div className="cp-search-field">
                      <Search size={18} />

                      <input
                        value={professionalSearch}
                        placeholder="Search professionals or services..."
                        onChange={(event) =>
                          setProfessionalSearch(event.target.value)
                        }
                      />

                      {professionalSearch && (
                        <button
                          aria-label="Clear search"
                          onClick={() => setProfessionalSearch("")}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>

                    <button
                      className={`cp-filter-button ${
                        availableOnly ? "active" : ""
                      }`}
                      aria-pressed={availableOnly}
                      onClick={() =>
                        setAvailableOnly(!availableOnly)
                      }
                    >
                      <span />
                      Available only
                    </button>
                  </div>

                  <div className="cp-demo-note">
                    Live professional profiles
                  </div>

                  {discoveryLoading ? <p role="status">Loading professionals...</p> : discoveryError ? <p role="alert">{discoveryError}</p> : visibleProfessionals.length === 0 ? (
                    <EmptyState
                      icon={Search}
                      title="No matching professionals"
                      description="Try a different service, name or location."
                    />
                  ) : (
                    <div className="cp-recommendation-grid">
                      {visibleProfessionals.map(
                        renderProfessionalCard
                      )}
                    </div>
                  )}

                  {!professionalSearch &&
                    recommendedProfessionals.length > 3 && (
                      <button
                        className="cp-view-all"
                        onClick={() =>
                          setShowAllProfessionals(
                            !showAllProfessionals
                          )
                        }
                      >
                        {showAllProfessionals
                          ? "Show Fewer Professionals"
                          : "Explore More Professionals"}

                        <ChevronRight size={17} />
                      </button>
                    )}
                </section>

                {/* RECENT ACTIVITY */}

                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>Recent Service Activity</h2>

                      <p>
                        Keep track of your latest bookings.
                      </p>
                    </div>

                    <button
                      className="cp-text-button"
                      onClick={() =>
                        changeTab("Service History")
                      }
                    >
                      View All
                      <ChevronRight size={16} />
                    </button>
                  </div>

                  {bookingLoading ? <p role="status">Loading bookings...</p> : bookingError ? <p role="alert">{bookingError}</p> : bookings.length === 0 ? (
                    <EmptyState
                      icon={Clock3}
                      title="No recent activity"
                      description="Your service bookings will appear here."
                    />
                  ) : (
                    bookings
                      .slice(0, 3)
                      .map((booking, index) =>
                        renderBooking(booking, index)
                      )
                  )}
                </section>
              </>
            )}

            {/* SAVED ADDRESSES */}

            {activeTab === "Addresses" && (
              <section className="cp-card">
                <div className="cp-card-heading">
                  <div>
                    <h2>Saved Addresses</h2>

                    <p>
                      Manage locations for your service bookings.
                    </p>
                  </div>

                  <button
                    className="cp-primary"
                    onClick={() => setModal("address")}
                  >
                    <Plus size={18} />
                    Add Address
                  </button>
                </div>

                {profile.addresses.length === 0 ? (
                  <EmptyState
                    icon={MapPin}
                    title="No saved addresses"
                    description="Add your home or workplace address for faster service bookings."
                  />
                ) : (
                  <div className="cp-address-grid">
                    {profile.addresses.map((item) => (
                      <div
                        className="cp-address-card"
                        key={item.id}
                      >
                        <div className="cp-address-top">
                          <div className="cp-info-icon">
                            {item.type === "Home" ? (
                              <Home size={21} />
                            ) : (
                              <Building2 size={21} />
                            )}
                          </div>

                          <button
                            className="cp-delete"
                            aria-label="Delete address"
                            onClick={() =>
                              removeAddress(item.id)
                            }
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        <h3>{item.type}</h3>
                        <p>{item.street}</p>

                        <p>
                          {item.city}, {item.state}
                        </p>

                        <p>PIN: {item.pincode}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* SAVED PROFESSIONALS */}

            {activeTab === "Saved Professionals" && (
              <section className="cp-card">
                <div className="cp-card-heading">
                  <div>
                    <h2>Saved Professionals</h2>

                    <p>
                      Your favourite service providers.
                    </p>
                  </div>

                  <Heart size={22} />
                </div>

                {savedProfessionals.length === 0 ? (
                  <>
                    <EmptyState
                      icon={Heart}
                      title="No saved professionals"
                      description="Professionals you add to your favourites will appear here."
                    />

                    <button
                      className="cp-view-all"
                      onClick={openRecommendations}
                    >
                      Discover Professionals
                      <ChevronRight size={17} />
                    </button>
                  </>
                ) : (
                  <div className="cp-recommendation-grid">
                    {savedProfessionals.map(
                      renderProfessionalCard
                    )}
                  </div>
                )}
              </section>
            )}

            {/* SERVICE HISTORY */}

            {activeTab === "Service History" && (
              <section className="cp-card">
                <div className="cp-card-heading">
                  <div>
                    <h2>Service History</h2>
                    <p>View all your service bookings.</p>
                  </div>

                  <CalendarDays size={23} />
                </div>

                {bookingLoading ? <p role="status">Loading bookings...</p> : bookingError ? <p role="alert">{bookingError}</p> : bookings.length === 0 ? (
                  <>
                    <EmptyState
                      icon={BriefcaseBusiness}
                      title="No service history yet"
                      description="Once you request a service, you can track its history here."
                    />

                    <button
                      className="cp-view-all"
                      onClick={openRecommendations}
                    >
                      Explore Services
                      <ChevronRight size={17} />
                    </button>
                  </>
                ) : (
                  bookings.map((booking, index) =>
                    renderBooking(booking, index, true)
                  )
                )}
              </section>
            )}

            {/* ACCOUNT SETTINGS */}

            {activeTab === "Settings" && (
              <>
                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>Notification Preferences</h2>

                      <p>
                        Choose the updates you want to receive.
                      </p>
                    </div>

                    <Bell size={22} />
                  </div>

                  {[
                    {
                      key: "bookings",
                      title: "Booking Updates",
                      text: "Updates about your service requests.",
                    },
                    {
                      key: "messages",
                      title: "New Messages",
                      text: "Messages from service professionals.",
                    },
                    {
                      key: "offers",
                      title: "Offers and Promotions",
                      text: "Special deals and service offers.",
                    },
                    {
                      key: "reminders",
                      title: "Service Reminders",
                      text: "Reminders about upcoming bookings.",
                    },
                  ].map((item) => (
                    <div
                      className="cp-setting-row"
                      key={item.key}
                    >
                      <div>
                        <h4>{item.title}</h4>
                        <p>{item.text}</p>
                      </div>

                      <button
                        role="switch"
                        aria-label={item.title}
                        aria-checked={
                          profile.notifications[item.key]
                        }
                        className={`cp-switch ${
                          profile.notifications[item.key]
                            ? "enabled"
                            : ""
                        }`}
                        onClick={() =>
                          toggleNotification(item.key)
                        }
                      >
                        <span />
                      </button>
                    </div>
                  ))}
                </section>

                <section className="cp-card">
                  <div className="cp-card-heading">
                    <div>
                      <h2>Privacy & Security</h2>

                      <p>
                        Manage your personal account details.
                      </p>
                    </div>

                    <LockKeyhole size={22} />
                  </div>

                  <div className="cp-setting-row">
                    <div>
                      <h4>Personal Information</h4>

                      <p>
                        Update your email and phone number.
                      </p>
                    </div>

                    <button
                      className="cp-secondary"
                      onClick={openEdit}
                    >
                      Manage
                    </button>
                  </div>

                  <div className="cp-setting-row">
                    <div>
                      <h4>Account Verification</h4>

                      <p>
                        Verification requires the account server.
                      </p>
                    </div>

                    <span className="cp-pending">
                      Not verified
                    </span>
                  </div>

                  <div className="cp-setting-row">
                    <div>
                      <h4>Stored Profile Data</h4>

                      <p>
                        Profile information is now stored in your account.
                      </p>
                    </div>

                    <button
                      className="cp-danger" disabled
                      onClick={() => {
                        if (
                          window.confirm(
                            "Clear all locally stored profile details?"
                          )
                        ) {
                          setToast("Your profile is stored securely in MongoDB. Edit individual fields instead.");
                        }
                      }}
                    >
                      Clear Data
                    </button>
                  </div>
                </section>
              </>
            )}
          </div>

          {/* RIGHT SIDEBAR */}

          <aside className="cp-right-sidebar">
            {/* PROFILE COMPLETION */}

            <section className="cp-card cp-completion-card">
              <div className="cp-card-heading">
                <h2>Profile Strength</h2>
                <ShieldCheck size={23} />
              </div>

              <div
                className="cp-progress-circle"
                style={{
                  background: `conic-gradient(
                    #087f75 ${completion * 3.6}deg,
                    #e9efee 0deg
                  )`,
                }}
              >
                <div className="cp-progress-inner">
                  <strong>{completion}%</strong>
                  <span>Completed</span>
                </div>
              </div>

              <h3>
                {completion === 100
                  ? "Your profile is complete!"
                  : "Complete your profile"}
              </h3>

              <p>
                A complete profile helps you book services
                more conveniently.
              </p>

              <div className="cp-checklist">
                {[
                  {
                    text: "Personal information",
                    done:
                      profile.name !== defaultProfile.name &&
                      !!profile.email,
                  },
                  {
                    text: "Profile photo",
                    done: !!profile.photo,
                  },
                  {
                    text: "Contact details",
                    done: !!profile.phone,
                  },
                  {
                    text: "Location",
                    done: !!profile.location,
                  },
                  {
                    text: "About me",
                    done: !!profile.about,
                  },
                  {
                    text: "Service preferences",
                    done: profile.categories.length > 0,
                  },
                  {
                    text: "Saved address",
                    done: profile.addresses.length > 0,
                  },
                ].map((item) => (
                  <div key={item.text}>
                    <CheckCircle2
                      size={17}
                      className={item.done ? "done" : "pending"}
                    />

                    <span>{item.text}</span>
                  </div>
                ))}
              </div>

              <button
                className="cp-primary cp-full"
                onClick={openEdit}
              >
                Update Profile
              </button>
            </section>

            {/* TOP PROFESSIONAL SUGGESTION */}

            {recommendedProfessionals.length > 0 && (
              <section className="cp-card cp-top-pick">
                <div className="cp-card-heading">
                  <div>
                    <h2>Top Pick for You</h2>
                    <p>Based on your preferences and availability.</p>
                  </div>

                  <Sparkles size={21} />
                </div>

                <div
                  className="cp-top-pick-avatar"
                  style={{
                    background:
                      recommendedProfessionals[0].color,
                  }}
                >
                  {recommendedProfessionals[0].photo ? <img src={recommendedProfessionals[0].photo} alt="" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/> : recommendedProfessionals[0].initials}
                </div>

                <h3>{recommendedProfessionals[0].name}</h3>

                <p>
                  {recommendedProfessionals[0].profession}
                </p>

                <div className="cp-top-pick-rating">
                  <Star size={16} fill="currentColor" />

                  <strong>
                    {recommendedProfessionals[0].rating}
                  </strong>

                  <span>
                    ({recommendedProfessionals[0].reviews} reviews)
                  </span>
                </div>

                <div className="cp-top-pick-details">
                  <span>
                    <MapPin size={15} />
                    {recommendedProfessionals[0].location}
                  </span>

                  <span>
                    <BriefcaseBusiness size={15} />
                    {recommendedProfessionals[0].experience}
                  </span>
                </div>

                <button
                  className="cp-primary cp-full"
                  onClick={() =>
                    viewProfessional(
                      recommendedProfessionals[0]
                    )
                  }
                >
                  View Professional
                  <ArrowUpRight size={16} />
                </button>

                <button
                  className="cp-view-all"
                  onClick={openRecommendations}
                >
                  See All Recommendations
                </button>
              </section>
            )}

            {/* ACCOUNT STATUS */}

            <section className="cp-card">
              <div className="cp-card-heading">
                <h2>Account Status</h2>
                <ShieldCheck size={22} />
              </div>

              <div className="cp-account-row">
                <span>Email added</span>

                <span
                  className={
                    profile.email
                      ? "cp-success"
                      : "cp-pending"
                  }
                >
                  {profile.email ? "Added" : "Pending"}
                </span>
              </div>

              <div className="cp-account-row">
                <span>Phone added</span>

                <span
                  className={
                    profile.phone
                      ? "cp-success"
                      : "cp-pending"
                  }
                >
                  {profile.phone ? "Added" : "Pending"}
                </span>
              </div>

              <div className="cp-account-row">
                <span>Account type</span>
                <strong>Customer</strong>
              </div>

              <div className="cp-account-row">
                <span>Identity verification</span>
                <span className="cp-pending">Pending</span>
              </div>
            </section>

            {/* QUICK ACCESS */}

            <section className="cp-card">
              <div className="cp-card-heading">
                <h2>Quick Access</h2>
              </div>

              {[
                {
                  icon: Users,
                  label: "Discover Professionals",
                  action: openRecommendations,
                },
                {
                  icon: CalendarDays,
                  label: "My Service History",
                  action: () => changeTab("Service History"),
                },
                {
                  icon: Heart,
                  label: "Saved Professionals",
                  action: () =>
                    changeTab("Saved Professionals"),
                },
                {
                  icon: MapPin,
                  label: "Manage Addresses",
                  action: () => changeTab("Addresses"),
                },
                {
                  icon: Settings,
                  label: "Account Settings",
                  action: () => changeTab("Settings"),
                },
                {
                  icon: MessageCircle,
                  label: "Ask SkillLink AI",
                  action: () => setAiOpen(true),
                },
                {
                  icon: Home,
                  label: "Customer Dashboard",
                  action: () =>
                    navigate("/customer/dashboard"),
                },
              ].map((item) => (
                <button
                  className="cp-quick-link"
                  key={item.label}
                  onClick={item.action}
                >
                  <item.icon size={19} />
                  <span>{item.label}</span>
                  <ChevronRight size={17} />
                </button>
              ))}
            </section>

            {/* AI PROMOTION */}

            <section className="cp-ai-promo">
              <div className="cp-ai-promo-icon">
                <Sparkles size={26} />
              </div>

              <span>YOUR SMART ASSISTANT</span>

              <h2>Need a helping hand?</h2>

              <p>
                Find the right professional, explore services
                and get assistance with SkillLink AI.
              </p>

              <button onClick={() => setAiOpen(true)}>
                <Bot size={19} />
                Ask SkillLink AI
              </button>
            </section>
          </aside>
        </div>

        {/* FOOTER */}

        <footer className="cp-footer">
          <div>
            <strong>
              Skill<span>Link</span>
            </strong>

            <p>
              Connecting skills. Creating opportunities.
            </p>
          </div>

          <p>
            © {new Date().getFullYear()} SkillLink.
            Developed by Team TheCore.
          </p>
        </footer>
      </main>

      {/* EDIT PROFILE MODAL */}

      {modal === "edit" && (
        <div
          className="cp-overlay"
          onClick={() => setModal("")}
        >
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit profile"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cp-modal-header">
              <div>
                <h2>Edit Profile</h2>
                <p>Update your personal information.</p>
              </div>

              <button
                className="cp-icon-button"
                aria-label="Close"
                onClick={() => setModal("")}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={saveProfile}>
              <div className="cp-form-grid">
                {[
                  {
                    key: "name",
                    label: "Full Name",
                    type: "text",
                  },
                  {
                    key: "email",
                    label: "Email Address",
                    type: "email",
                  },
                  {
                    key: "phone",
                    label: "Phone Number",
                    type: "tel",
                  },
                  {
                    key: "location",
                    label: "Location",
                    type: "text",
                  },
                  {
                    key: "dob",
                    label: "Date of Birth",
                    type: "date",
                  },
                ].map((field) => (
                  <label key={field.key}>
                    {field.label}

                    <input
                      type={field.type}
                      readOnly={field.key === "email"}
                      value={draft[field.key]}
                      required={field.key === "name"}
                      max={
                        field.key === "dob"
                          ? todayString
                          : undefined
                      }
                      onChange={(event) =>
                        setDraft((previous) => ({
                          ...previous,
                          [field.key]: event.target.value,
                        }))
                      }
                    />
                  </label>
                ))}

                <label>
                  Gender

                  <select
                    value={draft.gender}
                    onChange={(event) =>
                      setDraft((previous) => ({
                        ...previous,
                        gender: event.target.value,
                      }))
                    }
                  >
                    <option value="">Select gender</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                    <option>Prefer not to say</option>
                  </select>
                </label>
              </div>

              <label className="cp-form-label">
                About Me

                <textarea
                  rows={4}
                  maxLength={500}
                  value={draft.about}
                  placeholder="Write something about yourself..."
                  onChange={(event) =>
                    setDraft((previous) => ({
                      ...previous,
                      about: event.target.value,
                    }))
                  }
                />
              </label>

              <div className="cp-modal-actions">
                <button
                  type="button"
                  className="cp-secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="cp-primary"
                >
                  <Save size={17} />
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD ADDRESS MODAL */}

      {modal === "address" && (
        <div
          className="cp-overlay"
          onClick={() => setModal("")}
        >
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Add address"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cp-modal-header">
              <div>
                <h2>Add New Address</h2>

                <p>
                  Save a location for future bookings.
                </p>
              </div>

              <button
                className="cp-icon-button"
                aria-label="Close"
                onClick={() => setModal("")}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={addAddress}>
              <label className="cp-form-label">
                Address Type

                <select
                  value={address.type}
                  onChange={(event) =>
                    setAddress({
                      ...address,
                      type: event.target.value,
                    })
                  }
                >
                  <option>Home</option>
                  <option>Work</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="cp-form-label">
                House Number / Street Address

                <textarea
                  rows={3}
                  required
                  value={address.street}
                  onChange={(event) =>
                    setAddress({
                      ...address,
                      street: event.target.value,
                    })
                  }
                />
              </label>

              <div className="cp-form-grid">
                {[
                  ["city", "City"],
                  ["state", "State"],
                  ["pincode", "PIN Code"],
                ].map(([key, label]) => (
                  <label key={key}>
                    {label}

                    <input
                      required
                      value={address[key]}
                      maxLength={
                        key === "pincode" ? 6 : undefined
                      }
                      inputMode={
                        key === "pincode" ? "numeric" : "text"
                      }
                      onChange={(event) =>
                        setAddress({
                          ...address,
                          [key]: event.target.value,
                        })
                      }
                    />
                  </label>
                ))}
              </div>

              <div className="cp-modal-actions">
                <button
                  type="button"
                  className="cp-secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>

                <button
                  className="cp-primary"
                  type="submit"
                >
                  <MapPin size={17} />
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFESSIONAL DETAILS MODAL */}

      {modal === "professional" && selectedProfessional && (
        <div
          className="cp-overlay"
          onClick={() => setModal("")}
        >
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Professional details"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cp-modal-header">
              <div>
                <h2>Professional Profile</h2>
                <p>Explore skills and service details.</p>
              </div>

              <button
                className="cp-icon-button"
                aria-label="Close"
                onClick={() => setModal("")}
              >
                <X size={22} />
              </button>
            </div>

            <div className="cp-professional-modal-hero">
              <div
                className="cp-professional-large-avatar"
                style={{
                  background:
                    selectedProfessional.color || "#087f75",
                }}
              >
                {selectedProfessional.photo ? (
                  <img
                    src={selectedProfessional.photo}
                    alt={selectedProfessional.name}
                  />
                ) : (
                  selectedProfessional.initials ||
                  selectedProfessional.name?.[0]
                )}
              </div>

              <div>
                <h2>{selectedProfessional.name}</h2>
                <p>{selectedProfessional.profession}</p>

                <span className="cp-location">
                  <MapPin size={15} />
                  {selectedProfessional.location}
                </span>
              </div>
            </div>

            <div className="cp-demo-note">
              Registered SkillLink professional · Verification status may vary
            </div>

            <div className="cp-professional-modal-stats">
              <div>
                <Star size={21} />
                <strong>{selectedProfessional.rating}</strong>
                <small>Rating</small>
              </div>

              <div>
                <BriefcaseBusiness size={21} />
                <strong>
                  {selectedProfessional.experience}
                </strong>
                <small>Experience</small>
              </div>

              <div>
                <MessageCircle size={21} />
                <strong>{selectedProfessional.reviews}</strong>
                <small>Reviews</small>
              </div>
            </div>

            <div className="cp-modal-section">
              <h3>About Professional</h3>

              <p>
                {selectedProfessional.about ||
                  "No description available."}
              </p>
            </div>

            <div className="cp-modal-section">
              <h3>Skills & Expertise</h3>

              <div className="cp-professional-tags">
                {(selectedProfessional.skills || []).map(
                  (skill) => (
                    <span key={skill}>{skill}</span>
                  )
                )}
              </div>
            </div>

            <div className="cp-booking-summary">
              <IndianRupee size={23} />

              <div>
                <small>Service price</small>

                <h3>{formatBookingPrice(selectedProfessional.price)}</h3>
              </div>

              <span
                className={`cp-availability ${
                  selectedProfessional.available
                    ? "available"
                    : "unavailable"
                }`}
              >
                <i />

                {selectedProfessional.available
                  ? "Available"
                  : "Unavailable"}
              </span>
            </div>

            <div className="cp-modal-actions">
              <button
                className="cp-secondary"
                onClick={() =>
                  toggleProfessional(selectedProfessional)
                }
              >
                <Heart
                  size={18}
                  fill={
                    isSaved(selectedProfessional.id)
                      ? "currentColor"
                      : "none"
                  }
                />

                {isSaved(selectedProfessional.id)
                  ? "Saved"
                  : "Save Professional"}
              </button>

              <button
                className="cp-primary"
                disabled={!selectedProfessional.available}
                onClick={() =>
                  openBooking(selectedProfessional)
                }
              >
                <CalendarDays size={17} />
                Book Service
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SERVICE BOOKING MODAL */}

      {modal === "booking" && selectedProfessional && (
        <div
          className="cp-overlay"
          onClick={() => setModal("")}
        >
          <div
            className="cp-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Book service"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="cp-modal-header">
              <div>
                <h2>Book a Service</h2>
                <p>Send a booking request to this professional.</p>
              </div>

              <button
                className="cp-icon-button"
                aria-label="Close"
                onClick={() => setModal("")}
              >
                <X size={22} />
              </button>
            </div>

            <div className="cp-booking-summary">
              <div
                className="cp-recommendation-avatar"
                style={{
                  background:
                    selectedProfessional.color || "#087f75",
                }}
              >
                {selectedProfessional.initials}
              </div>

              <div>
                <h3>{selectedProfessional.name}</h3>
                <small>{selectedProfessional.profession}</small>
              </div>

              <strong className="cp-booking-price">
                {formatBookingPrice(selectedProfessional.price)}
              </strong>
            </div>

            <form onSubmit={submitBooking}>
              <div className="cp-form-grid cp-booking-fields">
                <label>
                  Preferred Date

                  <input
                    type="date"
                    min={todayString}
                    required
                    value={bookingForm.date}
                    onChange={(event) =>
                      setBookingForm({
                        ...bookingForm,
                        date: event.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Preferred Time

                  <input
                    type="time"
                    required
                    value={bookingForm.time}
                    onChange={(event) =>
                      setBookingForm({
                        ...bookingForm,
                        time: event.target.value,
                      })
                    }
                  />
                </label>
              </div>

              {profile.addresses.length > 0 && (
                <label className="cp-form-label">
                  Choose Saved Address

                  <select
                    defaultValue=""
                    onChange={(event) => {
                      const item = profile.addresses.find(
                        (entry) =>
                          String(entry.id) === event.target.value
                      );

                      if (item) {
                        setBookingForm({
                          ...bookingForm,
                          address: `${item.street}, ${item.city}, ${item.state} - ${item.pincode}`,
                        });
                      }
                    }}
                  >
                    <option value="">
                      Select a saved address
                    </option>

                    {profile.addresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.type} - {item.city}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="cp-form-label">
                Service Address

                <textarea
                  rows={3}
                  required
                  value={bookingForm.address}
                  placeholder="Enter your complete service address"
                  onChange={(event) =>
                    setBookingForm({
                      ...bookingForm,
                      address: event.target.value,
                    })
                  }
                />
              </label>

              <label className="cp-form-label">
                Service Requirements

                <textarea
                  rows={4}
                  maxLength={500}
                  value={bookingForm.description}
                  placeholder="Describe the service you need..."
                  onChange={(event) =>
                    setBookingForm({
                      ...bookingForm,
                      description: event.target.value,
                    })
                  }
                />
              </label>

              <div className="cp-booking-notice">
                <ShieldCheck size={20} />

                <p>
                  This sends a real booking request. The professional can provide a quotation. No payment is collected.
                </p>
              </div>

              <div className="cp-modal-actions">
                <button
                  type="button"
                  className="cp-secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="cp-primary"
                >
                  <CheckCircle2 size={18} />
                  Request Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}

      {toast && (
        <div className="cp-toast" role="status">
          <CheckCircle2 size={21} />

          <span>{toast}</span>

          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* FLOATING AI BUTTON */}

      {!aiOpen && (
        <button
          className="cp-ai-floating"
          onClick={() => setAiOpen(true)}
          aria-label="Open SkillLink AI"
        >
          <Bot size={29} />
          <span>Ask AI</span>
          <i />
        </button>
      )}

      {/* AI CHAT POPUP */}

      {aiOpen && (
        <section className="cp-ai-popup">
          <div className="cp-ai-header">
            <div className="cp-ai-avatar">
              <Bot size={27} />
            </div>

            <div>
              <h3>SkillLink AI</h3>
              <p>Your personal service assistant</p>
            </div>

            <button
              aria-label="Close AI chat"
              onClick={() => setAiOpen(false)}
            >
              <X size={23} />
            </button>
          </div>

          <div className="cp-ai-messages">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`cp-message ${message.role}`}
              >
                {message.role === "assistant" && (
                  <div className="cp-message-avatar">
                    <Bot size={17} />
                  </div>
                )}

                <div className="cp-message-bubble">
                  {message.content}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="cp-ai-suggestions">
                {[
                  "How do I book a service?",
                  "Help me find an electrician",
                  "How do I choose a professional?",
                  "Suggest services for my home",
                ].map((question) => (
                  <button
                    key={question}
                    onClick={() => sendAI(question)}
                  >
                    <Sparkles size={14} />
                    {question}
                  </button>
                ))}
              </div>
            )}

            {aiLoading && (
              <div className="cp-ai-typing">
                <span />
                <span />
                <span />
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          <form
            className="cp-ai-input"
            onSubmit={(event) => {
              event.preventDefault();
              sendAI();
            }}
          >
            <input
              value={aiInput}
              placeholder="Ask anything about services..."
              onChange={(event) =>
                setAiInput(event.target.value)
              }
            />

            <button
              type="submit"
              disabled={aiLoading || !aiInput.trim()}
              aria-label="Send message"
            >
              <Send size={19} />
            </button>
          </form>

          <div className="cp-ai-disclaimer">
            Powered by SkillLink AI · Team TheCore
          </div>
        </section>
      )}
    </div>
  );
}

export default CustomerProfile;
function fromUser(u) { return { ...defaultProfile,
    name: u.name ?? defaultProfile.name,
    email: u.email ?? defaultProfile.email,
    phone: u.phone ?? defaultProfile.phone,
    location: u.location ?? defaultProfile.location,
    gender: u.gender ?? defaultProfile.gender,
    dob: u.dob ?? defaultProfile.dob,
    about: u.about ?? defaultProfile.about,
    cover: u.cover ?? defaultProfile.cover,
    categories: u.categories ?? defaultProfile.categories,
    addresses: u.addresses ?? defaultProfile.addresses,
    notifications: u.notifications ?? defaultProfile.notifications,
    photo: u.profilePhoto || ""
  }; }
function CustomerProfile() {
  const { user } = useSession();
  return <CustomerProfileContent key={user.id} user={user} />;
}
