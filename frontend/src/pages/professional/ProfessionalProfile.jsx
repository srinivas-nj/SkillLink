import { useSession } from "../auth/SessionContext";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Settings } from "lucide-react";
import { authRequest } from "../auth/authApi";

import React, { useState, useEffect } from "react";
import "./ProfessionalProfile.css";
import { ProfileRecommendations } from "./ProfessionalTools";
import { useJobs } from "../auth/useJobs";

/* ========================================
   SKILLLINK PREMIUM PROFESSIONAL PROFILE
   Developed by Team TheCore
======================================== */

const initialProfile = {
  name: "",
  profession: "",
  location: "",
  phone: "",
  experience: "",
  available: true,
  photo: "",
  cover: "",
  about: "",
  skills: [],
  work: [],
  gallery: [],
  certificates: [],
};

const professions = ["Electrician", "Plumber", "Carpenter", "Painter", "Mechanic", "AC Technician", "Cleaning Professional", "Mason", "Gardener", "Appliance Repair"];

/* SVG ICON COMPONENT - NO EXTRA PACKAGES */

function Icon({ name, size = 20 }) {
  const paths = {
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    edit: (
      <>
        <path d="m16 3 5 5L8 21H3v-5L16 3Z" />
        <path d="m13 6 5 5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V3h8v4M3 13h18" />
      </>
    ),
    star: (
      <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />
    ),
    camera: (
      <>
        <path d="M4 6h4l2-3h4l2 3h4v15H4Z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8" cy="8" r="2" />
        <path d="m3 18 6-6 4 4 4-5 4 5" />
      </>
    ),
    award: (
      <>
        <circle cx="12" cy="8" r="5" />
        <path d="m8 12-2 9 6-3 6 3-2-9" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    back: <path d="M20 12H4m6-6-6 6 6 6" />,
    phone: (
      <path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 2-3 3-6 2C8 19 3 14 3 7c0-2 0-4 2-4Z" />
    ),
    eye: (
      <>
        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    layers: (
      <>
        <path d="m12 3 10 5-10 5L2 8l10-5Z" />
        <path d="m2 12 10 5 10-5M2 16l10 5 10-5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    shield: (
      <>
        <path d="m12 3 9 4v5c0 5-9 10-9 10S3 17 3 12V7l9-4Z" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),
    trend: (
      <path d="m3 18 7-7 4 4 7-9m-6 0h6v6" />
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || paths.user}
    </svg>
  );
}

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function ProfessionalProfileContent({ user }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => fromUser(user));
  const savingRef = React.useRef(false);
  async function persist(changes) {
    if (savingRef.current) { setMessage("Please wait for the current save."); return false; }
    savingRef.current = true;
    try {
      const patch = {};
      for (const [key,value] of Object.entries(changes)) {
        if (key === "email") continue;
        patch[key === "photo" ? "profilePhoto" : key === "available" ? "availability" : key === "experience" ? "experienceBand" : key] = key === "available" ? (value ? "available" : "unavailable") : value;
      }
      const data = await authRequest("/profile", patch);
      setProfile(fromUser(data.user));
      setMessage("Profile saved successfully.");
      return true;
    } catch (error) { setMessage(error.message); return false; }
    finally { savingRef.current = false; }
  }

  const [savedJobs] = useState(() =>
    readStorage(`skilllinkSavedJobs:${user.id}`, [])
  );

  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState({});
  const [editIndex, setEditIndex] = useState(null);
  const [message, setMessage] = useState("");
  const jobsApi = useJobs();

  useEffect(() => {
    if (!message) return;

    const timeout = setTimeout(() => {
      setMessage("");
    }, 4000);

    return () => clearTimeout(timeout);
  }, [message]);

  useEffect(() => {
    if (!modal) return;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setModal(null);
    };

    document.addEventListener("keydown", closeOnEscape);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = previousOverflow;
    };
  }, [modal]);

  const updateProfile = persist;

  /* PROFILE STRENGTH */

  const checklist = [
    {
      label: "Basic information",
      completed:
        profile.name &&
        profile.profession &&
        profile.location &&
        profile.phone &&
        profile.experience,
      section: "basic",
      weight: 40,
    },
    {
      label: "Profile photo",
      completed: profile.photo,
      section: "photo",
      weight: 10,
    },
    {
      label: "About yourself",
      completed: profile.about,
      section: "about",
      weight: 15,
    },
    {
      label: "Skills and services",
      completed: profile.skills.length,
      section: "skills",
      weight: 15,
    },
    {
      label: "Work experience",
      completed: profile.work.length,
      section: "work",
      weight: 10,
    },
    {
      label: "Work portfolio",
      completed: profile.gallery.length,
      section: "gallery",
      weight: 10,
    },
  ];

  const completion = checklist.reduce(
    (total, item) =>
      total + (item.completed ? item.weight : 0),
    0
  );

  /* EDIT PROFILE SECTIONS */

  const openEditor = (section, index = null) => {
    setEditIndex(index);

    if (section === "basic") {
      setDraft({
        name: profile.name,
        profession: profile.profession,
        location: profile.location,
        phone: profile.phone,
        experience: profile.experience,
      });
    } else if (section === "about") {
      setDraft({ about: profile.about });
    } else if (
      index !== null &&
      ["work", "certificates"].includes(section)
    ) {
      setDraft({ ...profile[section][index] });
    } else {
      setDraft({});
    }

    setModal(section);
  };

  const changeDraft = (event) => {
    setDraft((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  };

  const saveSection = async (event) => {
    event.preventDefault();

    const cleanedDraft = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ])
    );

    if (modal === "basic") {
      if (
        !cleanedDraft.name ||
        !cleanedDraft.profession ||
        !cleanedDraft.location
      ) {
        setMessage("Please complete the required information.");
        return;
      }

      if (!await updateProfile(cleanedDraft)) return;
    }

    if (modal === "about") {
      if (!await updateProfile({ about: cleanedDraft.about || "" })) return;
    }

    if (modal === "skills") {
      const skill = cleanedDraft.skill;

      if (!skill) return;

      if (
        profile.skills.some(
          (item) => item.toLowerCase() === skill.toLowerCase()
        )
      ) {
        setMessage("This skill is already added.");
        return;
      }

      if (!await updateProfile({skills: [...profile.skills, skill]})) return;
    }

    if (modal === "work" || modal === "certificates") {
      const items = [...profile[modal]];

      if (editIndex !== null) {
        items[editIndex] = cleanedDraft;
      } else {
        items.push(cleanedDraft);
      }

      if (!await updateProfile({ [modal]: items })) return;
    }

    setModal(null);
    setMessage("Profile updated successfully.");
  };

  /* IMAGE UPLOAD */

  const uploadImage = (event, section) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    ) {
      setMessage("Please upload a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > 500 * 1024) {
      setMessage("Please choose an image smaller than 500 KB.");
      return;
    }

    if (section === "gallery" && profile.gallery.length >= 6) {
      setMessage("You can upload up to 6 portfolio photos.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => persist({[section]: section === "gallery" ? [...profile.gallery, reader.result] : reader.result});
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const removeItem = (section, index) => {
    persist({[section]: profile[section].filter((_, i) => i !== index)});
  };

  /* REUSABLE SECTION HEADER */

  const sectionHeader = (
    icon,
    title,
    subtitle,
    section,
    buttonLabel = "Add"
  ) => (
    <div className="slp-section-header">
      <div className="slp-section-heading">
        <div className="slp-section-icon">
          <Icon name={icon} size={22} />
        </div>

        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      {section && (
        <button
          className="slp-outline-btn"
          onClick={() => openEditor(section)}
        >
          <Icon
            name={buttonLabel === "Edit" ? "edit" : "plus"}
            size={16}
          />
          {buttonLabel}
        </button>
      )}
    </div>
  );

  const emptyState = (icon, title, description, section) => (
    <div className="slp-empty">
      <div className="slp-empty-icon">
        <Icon name={icon} size={28} />
      </div>

      <h3>{title}</h3>
      <p>{description}</p>

      {section && (
        <button
          className="slp-text-btn"
          onClick={() => openEditor(section)}
        >
          Get started <Icon name="arrow" size={16} />
        </button>
      )}
    </div>
  );

  const modalTitles = {
    basic: "Edit basic information",
    about: "Tell us about yourself",
    skills: "Add a professional skill",
    work: editIndex !== null
      ? "Edit work experience"
      : "Add work experience",
    certificates: editIndex !== null
      ? "Edit certification"
      : "Add certification",
    sections: "Add profile section",
  };

  return (
    <div className="slp-page">
      <header className="slp-topbar">
        <div className="slp-topbar-inner">
          <button type="button" className="slp-top-back" onClick={() => navigate("/professional/dashboard")}><ArrowLeft size={20}/><span>Back to Dashboard</span></button>
          <div className="slp-top-brand">Skill<span>Link</span></div>
          <button type="button" className="slp-top-settings" aria-label="Account settings" onClick={() => navigate("/professional/settings")}><Settings size={21}/></button>
        </div>
      </header>
      <main className="slp-container">
        <header className="slp-page-heading">
          <div>
            <span className="slp-eyebrow">
              PROFESSIONAL WORKSPACE
            </span>

            <h1>My Professional Profile</h1>

            <p>
              Build your reputation. Showcase your skills.
              Discover new opportunities.
            </p>
          </div>

        </header>

        {/* NOTIFICATION */}

        {message && (
          <div className="slp-toast" role="status">
            <span>{message}</span>

            <button
              aria-label="Dismiss notification"
              onClick={() => setMessage("")}
            >
              <Icon name="close" size={18} />
            </button>
          </div>
        )}

        {/* MAIN PROFILE LAYOUT */}

        <div className="slp-layout">
          <div className="slp-main">

            {/* PREMIUM PROFILE INTRO */}

            <section className="slp-card slp-intro">
              <div
                className="slp-cover"
                style={
                  profile.cover
                    ? {
                        backgroundImage:
                          `linear-gradient(90deg, rgba(0,0,0,.45), transparent), url(${profile.cover})`,
                      }
                    : {}
                }
              >
                <div className="slp-cover-pattern" />

                <div className="slp-cover-content">
                  <span>SKILLLINK PROFESSIONAL</span>
                  <h2>Your skills.<br />Your future.</h2>
                  <p>Connecting talent with opportunity.</p>
                </div>

                <label className="slp-cover-edit">
                  <Icon name="camera" size={17} />
                  Edit cover

                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => uploadImage(e, "cover")}
                  />
                </label>
              </div>

              <div className="slp-intro-content">
                <div className="slp-avatar-row">
                  <label className="slp-avatar">
                    {profile.photo ? (
                      <img src={profile.photo} alt="Profile" />
                    ) : profile.name ? (
                      <span>
                        {profile.name.charAt(0).toUpperCase()}
                      </span>
                    ) : (
                      <Icon name="user" size={58} />
                    )}

                    <span className="slp-avatar-edit">
                      <Icon name="camera" size={17} />
                    </span>

                    <input
                      id="slp-photo-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={(e) => uploadImage(e, "photo")}
                    />
                  </label>

                  <button
                    className="slp-outline-btn"
                    onClick={() => openEditor("basic")}
                  >
                    <Icon name="edit" size={17} />
                    Edit profile
                  </button>
                </div>

                <div className="slp-identity">
                  <h1>{profile.name || "Your Name"}</h1>

                  <h3>
                    {profile.profession ||
                      "Add your professional title"}
                  </h3>

                  <div className="slp-location">
                    <Icon name="location" size={17} />
                    {profile.location || "Add your location"}
                  </div>

                  <div
                    className={`slp-status ${
                      profile.available ? "active" : "inactive"
                    }`}
                  >
                    <span />
                    {profile.available
                      ? "Available for work"
                      : profile.availability === "busy" ? "Currently busy" : "Currently unavailable"}
                  </div>
                </div>

                <div className="slp-profile-actions">
                  <button
                    className="slp-primary-btn"
                    onClick={() => openEditor("sections")}
                  >
                    <Icon name="plus" size={19} />
                    Add profile section
                  </button>

                  <button
                    className="slp-outline-btn"
                    onClick={() =>
                      updateProfile({
                        available: !profile.available,
                      })
                    }
                  >
                    <Icon name="clock" size={18} />
                    {profile.available
                      ? "Set unavailable"
                      : "Set available"}
                  </button>
                </div>

                {/* PROFESSIONAL STATISTICS */}

                <div className="slp-stats">
                  {[
                    [
                      "briefcase",
                      profile.completedJobs ?? 0,
                      "Completed jobs",
                    ],
                    [
                      "star",
                      profile.rating ?? 0,
                      "Customer rating",
                    ],
                    [
                      "clock",
                      profile.experience || "—",
                      "Experience",
                    ],
                  ].map(([icon, value, label]) => (
                    <div className="slp-stat" key={label}>
                      <div className="slp-stat-icon">
                        <Icon name={icon} size={21} />
                      </div>

                      <strong>{value}</strong>
                      <span>{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* ABOUT */}

            <section className="slp-card slp-section">
              {sectionHeader(
                "user",
                "About Me",
                "Introduce yourself to potential customers.",
                "about",
                "Edit"
              )}

              {profile.about ? (
                <p className="slp-about-text">
                  {profile.about}
                </p>
              ) : (
                emptyState(
                  "user",
                  "Let customers get to know you",
                  "Write a short introduction about your experience, expertise and the services you provide.",
                  "about"
                )
              )}
            </section>

            {/* SKILLS */}

            <section className="slp-card slp-section">
              {sectionHeader(
                "layers",
                "Skills & Services",
                "Highlight what you do best.",
                "skills"
              )}

              {profile.skills.length ? (
                <div className="slp-skills">
                  {profile.skills.map((skill, index) => (
                    <span className="slp-skill" key={index}>
                      <Icon name="check" size={16} />
                      {skill}

                      <button
                        aria-label={`Remove ${skill}`}
                        onClick={() =>
                          removeItem("skills", index)
                        }
                      >
                        <Icon name="close" size={15} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                emptyState(
                  "layers",
                  "Showcase your expertise",
                  "Add your skills so customers can discover the services you offer.",
                  "skills"
                )
              )}
            </section>

            {/* EXPERIENCE */}

            <section className="slp-card slp-section">
              {sectionHeader(
                "briefcase",
                "Work Experience",
                "Show your professional journey.",
                "work"
              )}

              {!profile.work.length &&
                emptyState(
                  "briefcase",
                  "Build your professional history",
                  "Add previous jobs, freelance projects or self-employment experience.",
                  "work"
                )}

              {profile.work.map((item, index) => (
                <div className="slp-entry" key={index}>
                  <div className="slp-entry-icon">
                    <Icon name="briefcase" size={25} />
                  </div>

                  <div className="slp-entry-details">
                    <h3>{item.title}</h3>
                    <p>{item.company}</p>
                    <small>{item.duration}</small>
                    <p>{item.description}</p>
                  </div>

                  <div className="slp-entry-actions">
                    <button
                      aria-label="Edit experience"
                      onClick={() =>
                        openEditor("work", index)
                      }
                    >
                      <Icon name="edit" size={17} />
                    </button>

                    <button
                      aria-label="Remove experience"
                      onClick={() =>
                        removeItem("work", index)
                      }
                    >
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </section>

            {/* PORTFOLIO */}

            <section className="slp-card slp-section">
              <div className="slp-section-header">
                <div className="slp-section-heading">
                  <div className="slp-section-icon">
                    <Icon name="image" size={22} />
                  </div>

                  <div>
                    <h2>Work Portfolio</h2>
                    <p>Let your completed work speak for you.</p>
                  </div>
                </div>

                <label className="slp-outline-btn">
                  <Icon name="plus" size={17} />
                  Add photo

                  <input
                    id="slp-gallery-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) =>
                      uploadImage(e, "gallery")
                    }
                  />
                </label>
              </div>

              {!profile.gallery.length && (
                <label className="slp-upload-area">
                  <div className="slp-empty-icon">
                    <Icon name="camera" size={32} />
                  </div>

                  <h3>Showcase your best work</h3>

                  <p>
                    Upload photos of your completed projects
                    and build customer confidence.
                  </p>

                  <span className="slp-primary-btn">
                    Upload work photos
                  </span>

                  <small>JPG, PNG or WebP · Max 500 KB each</small>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) =>
                      uploadImage(e, "gallery")
                    }
                  />
                </label>
              )}

              <div className="slp-gallery">
                {profile.gallery.map((photo, index) => (
                  <div className="slp-gallery-item" key={index}>
                    <img
                      src={photo}
                      alt={`Work portfolio ${index + 1}`}
                    />

                    <button
                      aria-label="Remove photo"
                      onClick={() =>
                        removeItem("gallery", index)
                      }
                    >
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* CERTIFICATIONS */}

            <section className="slp-card slp-section">
              {sectionHeader(
                "award",
                "Certifications & Achievements",
                "Strengthen your professional credibility.",
                "certificates"
              )}

              {!profile.certificates.length &&
                emptyState(
                  "award",
                  "Highlight your qualifications",
                  "Add training certificates, professional qualifications or achievements. This section is optional.",
                  "certificates"
                )}

              {profile.certificates.map((item, index) => (
                <div className="slp-entry" key={index}>
                  <div className="slp-entry-icon">
                    <Icon name="award" size={25} />
                  </div>

                  <div className="slp-entry-details">
                    <h3>{item.certificate}</h3>
                    <p>{item.organization}</p>
                    <small>{item.year}</small>
                  </div>

                  <div className="slp-entry-actions">
                    <button
                      aria-label="Edit certification"
                      onClick={() =>
                        openEditor("certificates", index)
                      }
                    >
                      <Icon name="edit" size={17} />
                    </button>

                    <button
                      aria-label="Remove certification"
                      onClick={() =>
                        removeItem("certificates", index)
                      }
                    >
                      <Icon name="close" size={17} />
                    </button>
                  </div>
                </div>
              ))}
            </section>

            {/* REVIEWS */}

            <section className="slp-card slp-section">
              {sectionHeader(
                "star",
                "Customer Reviews",
                "Your reputation is your greatest asset."
              )}

              {emptyState(
                "star",
                "Your reviews will appear here",
                "Once you complete jobs through SkillLink, customer ratings and feedback will appear in this section."
              )}
            </section>
          </div>

          {/* RIGHT SIDEBAR */}

          <aside className="slp-sidebar">

            {/* PROFILE STRENGTH */}

            <section className="slp-card slp-side-card">
              <div className="slp-side-heading">
                <Icon name="trend" size={22} />
                <h2>Profile Strength</h2>
              </div>

              <div
                className="slp-progress-ring"
                style={{
                  "--progress": `${completion}%`,
                }}
                role="progressbar"
                aria-valuenow={completion}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div>
                  <strong>{completion}%</strong>
                  <span>Completed</span>
                </div>
              </div>

              <h3 className="slp-strength-label">
                {completion === 100
                  ? "Excellent profile!"
                  : completion >= 60
                  ? "Looking good!"
                  : "Build your profile"}
              </h3>

              <p className="slp-side-description">
                A complete profile helps customers understand
                your expertise and services.
              </p>

              <div className="slp-checklist">
                {checklist.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (
                        item.section === "photo" ||
                        item.section === "gallery"
                      ) {
                        document
                          .getElementById(
                            `slp-${item.section}-input`
                          )
                          ?.click();
                      } else {
                        openEditor(item.section);
                      }
                    }}
                  >
                    <span
                      className={
                        item.completed
                          ? "slp-check completed"
                          : "slp-check"
                      }
                    >
                      {item.completed && (
                        <Icon name="check" size={14} />
                      )}
                    </span>

                    {item.label}

                    <Icon name="arrow" size={15} />
                  </button>
                ))}
              </div>
            </section>

            {/* ANALYTICS */}

            <section className="slp-card slp-side-card">
              <div className="slp-side-heading">
                <Icon name="eye" size={22} />
                <h2>Profile Analytics</h2>
              </div>

              <div className="slp-analytics">
                {[
                  ["eye", "Profile views", "—"],
                  ["briefcase", "Saved jobs", jobsApi.loading || jobsApi.error ? "—" : jobsApi.jobs.filter(j => savedJobs.includes(j.id)).length],
                  [
                    "trend",
                    "Applications",
                    jobsApi.loading || jobsApi.error ? "—" : jobsApi.applications.length,
                  ],
                  ["star", "Customer reviews", "—"],
                ].map(([icon, label, value]) => (
                  <div className="slp-analytics-row" key={label}>
                    <div className="slp-mini-icon">
                      <Icon name={icon} size={19} />
                    </div>

                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>

              <small className="slp-muted">
                Profile view analytics are not tracked yet.
              </small>
            </section>

            {/* CONTACT INFORMATION */}

            <section className="slp-card slp-side-card">
              <div className="slp-side-heading">
                <Icon name="phone" size={22} />
                <h2>Contact Information</h2>
              </div>

              <div className="slp-contact-row">
                <Icon name="phone" size={19} />

                <div>
                  <small>Mobile number</small>
                  <p>{profile.phone || "Not added"}</p>
                </div>
              </div>

              <div className="slp-contact-row">
                <Icon name="location" size={19} />

                <div>
                  <small>Location</small>
                  <p>{profile.location || "Not added"}</p>
                </div>
              </div>

              <button
                className="slp-outline-btn slp-full"
                onClick={() => openEditor("basic")}
              >
                <Icon name="edit" size={16} />
                Edit contact details
              </button>
            </section>

            {/* PROFILE TIPS */}

            <section className="slp-tips-card">
              <div className="slp-tips-icon">
                <Icon name="shield" size={28} />
              </div>

              <h2>Stand out on SkillLink</h2>

              <p>
                Build a trustworthy professional profile
                and make a great first impression.
              </p>

              <ul>
                <li>Use a clear professional photo.</li>
                <li>Keep your skills up to date.</li>
                <li>Showcase your best completed work.</li>
                <li>Respond promptly to customers.</li>
                <li>Keep your availability updated.</li>
              </ul>

              <button
                className="slp-primary-btn slp-full"
                onClick={() => openEditor("sections")}
              >
                Improve my profile
                <Icon name="arrow" size={17} />
              </button>
            </section>
          </aside>
        </div>

        {/* RECOMMENDED JOBS */}

        <section className="slp-jobs-section">
          <div className="slp-jobs-banner">
            <div>
              <span className="slp-eyebrow">
                YOUR NEXT OPPORTUNITY
              </span>

              <h2>Turn your skills into opportunities.</h2>

              <p>
                Explore work opportunities, grow your
                experience and build your professional career.
              </p>
            </div>

            <div className="slp-jobs-banner-icon">
              <Icon name="briefcase" size={65} />
            </div>
          </div>

          <ProfileRecommendations profile={profile} jobsApi={jobsApi} />
        </section>
      </main>

      {/* MANUAL COPYRIGHT FOOTER */}

      <footer className="slp-footer">
        <div className="slp-footer-brand">
          Skill<span>Link</span>
        </div>

        <p>Connecting Skills. Creating Opportunities.</p>

        <div className="slp-footer-divider" />

        <p className="slp-copyright">
          © {new Date().getFullYear()} SkillLink
          <span> · </span>
          Team TheCore
        </p>

        <small>All rights reserved.</small>
      </footer>

      {/* EDIT MODALS */}

      {modal && (
        <div
          className="slp-modal-overlay"
          onClick={() => setModal(null)}
        >
          <section
            className="slp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="slp-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="slp-modal-header">
              <div>
                <span className="slp-eyebrow">
                  SKILLLINK PROFILE
                </span>

                <h2 id="slp-modal-title">
                  {modalTitles[modal]}
                </h2>
              </div>

              <button
                aria-label="Close dialog"
                onClick={() => setModal(null)}
              >
                <Icon name="close" size={23} />
              </button>
            </div>

            {/* ADD PROFILE SECTION */}

            {modal === "sections" ? (
              <div className="slp-section-options">
                {[
                  ["user", "basic", "Basic information"],
                  ["edit", "about", "About yourself"],
                  ["layers", "skills", "Skills & services"],
                  ["briefcase", "work", "Work experience"],
                  ["award", "certificates", "Certifications"],
                ].map(([icon, section, label]) => (
                  <button
                    key={section}
                    onClick={() => openEditor(section)}
                  >
                    <Icon name={icon} size={21} />
                    <span>{label}</span>
                    <Icon name="plus" size={19} />
                  </button>
                ))}

                <label className="slp-option-upload">
                  <Icon name="image" size={21} />
                  <span>Work portfolio photo</span>
                  <Icon name="plus" size={19} />

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) => {
                      uploadImage(e, "gallery");
                      setModal(null);
                    }}
                  />
                </label>
              </div>
            ) : (

              /* PROFILE EDIT FORMS */

              <form onSubmit={saveSection}>
                <div className="slp-modal-body">

                  {modal === "basic" && (
                    <>
                      <label>
                        Full name *
                        <input
                          name="name"
                          value={draft.name || ""}
                          onChange={changeDraft}
                          placeholder="Enter your full name"
                          maxLength={80}
                          required
                        />
                      </label>

                      <label>
                        Profession *
                        <select
                          name="profession"
                          value={draft.profession || ""}
                          onChange={changeDraft}
                          required
                        >
                          <option value="">
                            Select your profession
                          </option>

                          {professions.map((profession) => (
                            <option
                              key={profession}
                              value={profession}
                            >
                              {profession}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Location *
                        <input
                          name="location"
                          value={draft.location || ""}
                          onChange={changeDraft}
                          placeholder="City, State"
                          required
                        />
                      </label>

                      <label>
                        Mobile number *
                        <input
                          type="tel"
                          name="phone"
                          value={draft.phone || ""}
                          onChange={changeDraft}
                          pattern="[0-9]{10}"
                          maxLength={10}
                          placeholder="10-digit mobile number"
                          required
                        />
                      </label>

                      <label>
                        Experience *
                        <select
                          name="experience"
                          value={draft.experience || ""}
                          onChange={changeDraft}
                          required
                        >
                          <option value="">
                            Select experience
                          </option>
                          <option>Fresher</option>
                          <option>Less than 1 year</option>
                          <option>1–3 years</option>
                          <option>3–5 years</option>
                          <option>5–10 years</option>
                          <option>10+ years</option>
                        </select>
                      </label>
                    </>
                  )}

                  {modal === "about" && (
                    <label>
                      Professional introduction

                      <textarea
                        name="about"
                        rows={6}
                        maxLength={1000}
                        value={draft.about || ""}
                        onChange={changeDraft}
                        placeholder="Introduce yourself, your experience and the services you provide..."
                      />

                      <small>
                        {(draft.about || "").length}/1000
                        characters
                      </small>
                    </label>
                  )}

                  {modal === "skills" && (
                    <label>
                      Skill or service *

                      <input
                        name="skill"
                        value={draft.skill || ""}
                        onChange={changeDraft}
                        placeholder="Example: Electrical wiring"
                        maxLength={60}
                        required
                      />
                    </label>
                  )}

                  {modal === "work" && (
                    <>
                      <label>
                        Job title *

                        <input
                          name="title"
                          value={draft.title || ""}
                          onChange={changeDraft}
                          placeholder="Example: Electrician"
                          required
                        />
                      </label>

                      <label>
                        Company or self-employed *

                        <input
                          name="company"
                          value={draft.company || ""}
                          onChange={changeDraft}
                          placeholder="Company name or self-employed"
                          required
                        />
                      </label>

                      <label>
                        Duration *

                        <input
                          name="duration"
                          value={draft.duration || ""}
                          onChange={changeDraft}
                          placeholder="2022 - Present"
                          required
                        />
                      </label>

                      <label>
                        Work description

                        <textarea
                          name="description"
                          rows={4}
                          value={draft.description || ""}
                          onChange={changeDraft}
                          placeholder="Describe your responsibilities..."
                        />
                      </label>
                    </>
                  )}

                  {modal === "certificates" && (
                    <>
                      <label>
                        Certificate name *

                        <input
                          name="certificate"
                          value={draft.certificate || ""}
                          onChange={changeDraft}
                          placeholder="Certificate name"
                          required
                        />
                      </label>

                      <label>
                        Issuing organization *

                        <input
                          name="organization"
                          value={draft.organization || ""}
                          onChange={changeDraft}
                          placeholder="Organization name"
                          required
                        />
                      </label>

                      <label>
                        Year

                        <input
                          name="year"
                          type="number"
                          min="1950"
                          max={new Date().getFullYear()}
                          value={draft.year || ""}
                          onChange={changeDraft}
                          placeholder="2026"
                        />
                      </label>
                    </>
                  )}
                </div>

                <div className="slp-modal-footer">
                  <button
                    type="button"
                    className="slp-outline-btn"
                    onClick={() => setModal(null)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="slp-primary-btn"
                  >
                    <Icon name="check" size={18} />
                    Save changes
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default ProfessionalProfile;

function fromUser(u) { return { ...initialProfile,
    name: u.name ?? initialProfile.name,
    profession: u.profession ?? initialProfile.profession,
    location: u.location ?? initialProfile.location,
    phone: u.phone ?? initialProfile.phone,
    cover: u.cover ?? initialProfile.cover,
    about: u.about ?? initialProfile.about,
    skills: u.skills ?? initialProfile.skills,
    work: u.work ?? initialProfile.work,
    gallery: u.gallery ?? initialProfile.gallery,
    certificates: u.certificates ?? initialProfile.certificates,
    completedJobs: u.completedJobs ?? 0,
    rating: u.rating ?? 0,
    photo: u.profilePhoto || "",
    availability: u.availability || "available",
    available: (u.availability || "available") === "available",
    experience: u.experienceBand || (u.experience ? "" : "Fresher")
  }; }
function ProfessionalProfile() {
  const { user } = useSession();
  return <ProfessionalProfileContent key={user.id} user={user} />;
}
