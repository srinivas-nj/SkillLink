
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock3,
  HeartHandshake,
  Hammer,
  Leaf,
  MapPin,
  Menu,
  Paintbrush,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wrench,
  X,
  Zap,
  Car,
  Snowflake,
  Home,
} from "lucide-react";
import "./HomePage.css";

const professions = [
  { name: "Electrician", description: "Wiring, repairs & installations", icon: Zap },
  { name: "Plumber", description: "Pipes, taps & water systems", icon: Wrench },
  { name: "Carpenter", description: "Furniture & woodwork", icon: Hammer },
  { name: "Painter", description: "Interior & exterior painting", icon: Paintbrush },
  { name: "Mechanic", description: "Vehicle care & repairs", icon: Car },
  { name: "AC Technician", description: "Cooling & air conditioning", icon: Snowflake },
  { name: "Cleaning Professional", description: "Home & office cleaning", icon: Sparkles },
  { name: "Mason", description: "Construction & renovation", icon: Home },
  { name: "Gardener", description: "Gardens & outdoor spaces", icon: Leaf },
  { name: "Appliance Repair", description: "Repairs for home appliances", icon: Wrench },
];

const steps = [
  {
    number: "01",
    title: "Tell us what you need",
    description: "Choose a service and share a few details about the work.",
  },
  {
    number: "02",
    title: "Discover skilled people",
    description: "Explore professional profiles, experience and customer reviews.",
  },
  {
    number: "03",
    title: "Connect with confidence",
    description: "Contact a professional and arrange the service directly.",
  },
];

const benefits = [
  {
    icon: ShieldCheck,
    title: "Trust starts with transparency",
    description: "Make informed decisions with clear profiles, service details and customer feedback.",
  },
  {
    icon: BadgeCheck,
    title: "Skills deserve recognition",
    description: "Give skilled professionals a place to showcase their work and experience.",
  },
  {
    icon: MapPin,
    title: "Closer to your community",
    description: "Discover services based on your selected location.",
  },
  {
    icon: HeartHandshake,
    title: "Connections that matter",
    description: "Bring people and skilled professionals together through one simple platform.",
  },
];

const faqs = [
  {
    question: "What is SkillLink?",
    answer:
      "SkillLink is a service marketplace designed to connect people who need services with skilled professionals who offer them.",
  },
  {
    question: "Can I register as a professional?",
    answer:
      "Yes. Choose Skilled Professional during registration, select your profession and create your professional profile.",
  },
  {
    question: "Can I choose my location?",
    answer:
      "Yes. You can select your country, state, district and city or village. Using your current location can also be optional.",
  },
  {
    question: "Is SkillLink available across India?",
    answer:
      "The platform is being designed with India as its initial market and an architecture that can expand to other countries.",
  },
  {
    question: "Can I use SkillLink in Telugu or Hindi?",
    answer:
      "The initial language plan includes English, Telugu and Hindi. Language selection will be available as the multilingual experience is implemented.",
  },
];

function HomePage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const filteredProfessions = useMemo(() => {
    const normalized = searchTerm.trim().toLowerCase();

    if (!normalized) return professions;

    return professions.filter((profession) =>
      `${profession.name} ${profession.description}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [searchTerm]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="skilllink-home">
      <div className="announcement-bar">
        <span className="announcement-dot" />
        Built to bring local skills and opportunities closer.
        <Link to="/register">
          Join SkillLink <ArrowUpRight size={14} />
        </Link>
      </div>

      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="brand" onClick={closeMenu}>
            <span className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">Skill<span>Link</span></span>
          </Link>

          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`}>
            <a href="#services" onClick={closeMenu}>Explore services</a>
            <a href="#how-it-works" onClick={closeMenu}>How it works</a>
            <a href="#about" onClick={closeMenu}>About us</a>
            <a href="#faq" onClick={closeMenu}>FAQs</a>
            <div className="mobile-nav-actions">
              <Link to="/login" className="button button-outline" onClick={closeMenu}>
                Log in
              </Link>
              <Link to="/register" className="button button-primary" onClick={closeMenu}>
                Get started <ArrowRight size={16} />
              </Link>
            </div>
          </nav>

          <div className="header-actions">
            <Link to="/login" className="login-link">Log in</Link>
            <Link to="/register" className="button button-primary header-cta">
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-glow hero-glow-one" />
          <div className="hero-glow hero-glow-two" />

          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow eyebrow-light">
                <span className="eyebrow-line" />
                THE RIGHT SKILLS. THE RIGHT CONNECTIONS.
              </div>

              <h1>
                Every skill has a place.
                <span> Every connection</span>
                <span className="hero-heading-last">has a purpose.</span>
              </h1>

              <p className="hero-description">
                Find the right skilled professional for your needs, or bring
                your talent to people looking for it. Meaningful connections
                start here.
              </p>

              <form
                className="hero-search"
                onSubmit={(event) => {
                  event.preventDefault();
                  document.getElementById("services")?.scrollIntoView({
                    behavior: "smooth",
                  });
                }}
              >
                <Search size={20} />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="What service are you looking for?"
                  aria-label="Search services"
                />
                <button type="submit">
                  Explore <ArrowRight size={17} />
                </button>
              </form>

              <div className="hero-trust-line">
                <div className="trust-avatars" aria-hidden="true">
                  <span>S</span>
                  <span>R</span>
                  <span>A</span>
                  <span>+</span>
                </div>
                <p>
                  A place for people, skills and opportunities.
                </p>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-image-frame">
                <img
                  src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=1100&q=85"
                  alt="Skilled electrician working on a home installation"
                />
                <div className="image-shade" />
                <div className="hero-image-caption">
                  <span className="caption-icon"><Wrench size={17} /></span>
                  <div>
                    <strong>Skill meets opportunity</strong>
                    <small>Good work starts with the right connection.</small>
                  </div>
                </div>
              </div>

              <div className="floating-note floating-note-top">
                <span className="floating-icon"><ShieldCheck size={19} /></span>
                <div>
                  <strong>People-first platform</strong>
                  <small>Designed around trust</small>
                </div>
              </div>

              <div className="floating-note floating-note-bottom">
                <span className="floating-icon gold-icon"><MapPin size={19} /></span>
                <div>
                  <strong>Local connections</strong>
                  <small>Starting across India</small>
                </div>
              </div>
              <div className="hero-visual-decoration" />
            </div>
          </div>

          <div className="hero-bottom">
            <span>DISCOVER</span>
            <span className="hero-bottom-line" />
            <span>CONNECT</span>
            <span className="hero-bottom-line" />
            <span>GROW TOGETHER</span>
          </div>
        </section>

        <section className="intro-strip" id="about">
          <div className="intro-strip-inner">
            <p>
              A simpler way to connect <span>skills</span> with <span>needs.</span>
            </p>
            <div className="intro-strip-note">
              <Sparkles size={17} />
              <span>Built for everyday services and real opportunities.</span>
            </div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-line" />
                EXPLORE SKILLS
              </div>
              <h2>What do you need<br />a hand with?</h2>
              <p className="section-description">
                Explore services across everyday needs and connect with people
                who have the skills to help.
              </p>
            </div>
            <Link to="/register" className="text-link">
              Explore all services <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="service-search-small">
            <Search size={18} />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search a profession..."
              aria-label="Filter professions"
            />
            {searchTerm && (
              <button type="button" onClick={() => setSearchTerm("")}>
                Clear
              </button>
            )}
          </div>

          <div className="profession-grid">
            {filteredProfessions.map((profession) => {
              const Icon = profession.icon;

              return (
                <Link
                  to="/register"
                  className="profession-card"
                  key={profession.name}
                  aria-label={`Register to explore ${profession.name}`}
                >
                  <div className="profession-icon"><Icon size={23} /></div>
                  <div className="profession-card-text">
                    <h3>{profession.name}</h3>
                    <p>{profession.description}</p>
                  </div>
                  <ArrowUpRight className="profession-arrow" size={18} />
                </Link>
              );
            })}
          </div>

          {filteredProfessions.length === 0 && (
            <div className="empty-search">
              <Search size={25} />
              <h3>No matching profession found</h3>
              <p>Try another service name or browse all available categories.</p>
              <button className="button button-outline" onClick={() => setSearchTerm("")}>
                Show all professions
              </button>
            </div>
          )}

          <p className="category-note">
            More skills and service categories can be added as the community grows.
          </p>
        </section>

        <section className="audience-section">
          <div className="audience-heading">
            <div className="eyebrow eyebrow-light">
              <span className="eyebrow-line" />
              ONE PLATFORM. TWO SIDES. SHARED OPPORTUNITY.
            </div>
            <h2>However you connect,<br />there's a place for you.</h2>
          </div>

          <div className="audience-grid">
            <article className="audience-card customer-card">
              <div className="audience-card-top">
                <span className="audience-number">01 / CUSTOMER</span>
                <span className="audience-icon"><Users size={22} /></span>
              </div>
              <div className="audience-card-content">
                <h3>Looking for a<br />skilled professional?</h3>
                <p>
                  Find people with the skills you need. Explore their profiles,
                  understand their experience and make the connection.
                </p>
                <ul>
                  <li><CheckCircle2 size={17} /> Discover services by location</li>
                  <li><CheckCircle2 size={17} /> Explore professional profiles</li>
                  <li><CheckCircle2 size={17} /> Manage your service requests</li>
                </ul>
                <Link to="/register" className="button button-light">
                  Find a professional <ArrowRight size={17} />
                </Link>
              </div>
              <div className="audience-decoration audience-decoration-one" />
            </article>

            <article className="audience-card professional-card">
              <div className="audience-card-top">
                <span className="audience-number">02 / SKILLED PROFESSIONAL</span>
                <span className="audience-icon"><Wrench size={22} /></span>
              </div>
              <div className="audience-card-content">
                <h3>Ready to share<br />your skills?</h3>
                <p>
                  Create your professional profile, showcase your experience
                  and connect with people who need your work.
                </p>
                <ul>
                  <li><CheckCircle2 size={17} /> Showcase your skills</li>
                  <li><CheckCircle2 size={17} /> Manage service requests</li>
                  <li><CheckCircle2 size={17} /> Build your reputation</li>
                </ul>
                <Link to="/register" className="button button-gold">
                  Join as a professional <ArrowRight size={17} />
                </Link>
              </div>
              <div className="audience-decoration audience-decoration-two" />
            </article>
          </div>
        </section>

        <section className="section how-section" id="how-it-works">
          <div className="section-heading centered-heading">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              SIMPLE BY DESIGN
              <span className="eyebrow-line" />
            </div>
            <h2>Good connections.<br /><span>Made simple.</span></h2>
            <p className="section-description">
              From finding a service to connecting with the right person,
              SkillLink keeps the experience straightforward.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <span className="step-number">{step.number}</span>
                <div className="step-connector" />
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="values-section">
          <div className="values-image">
            <img
              src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1000&q=85"
              alt="Professional carefully working on a home improvement task"
              loading="lazy"
            />
            <div className="values-image-label">
              <Star size={17} fill="currentColor" />
              <span>Every skill matters.</span>
            </div>
          </div>

          <div className="values-content">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              WHY SKILLLINK
            </div>
            <h2>More than a listing.<br /><span>A meaningful connection.</span></h2>
            <p className="section-description">
              We believe finding help and finding opportunities should feel
              simple, clear and accessible. SkillLink is designed to make
              those connections easier.
            </p>

            <div className="benefit-list">
              {benefits.map((benefit) => {
                const Icon = benefit.icon;

                return (
                  <div className="benefit-item" key={benefit.title}>
                    <div className="benefit-icon"><Icon size={21} /></div>
                    <div>
                      <h3>{benefit.title}</h3>
                      <p>{benefit.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="trust-section">
          <div className="trust-section-inner">
            <div className="trust-heading">
              <div className="eyebrow eyebrow-light">
                <span className="eyebrow-line" />
                OUR COMMITMENT
              </div>
              <h2>Connections built<br />on clarity and trust.</h2>
              <p>
                A good service experience starts with knowing who you're
                connecting with. SkillLink is being designed to make profiles,
                communication and service details easier to understand.
              </p>
              <Link to="/register" className="button button-gold">
                Be part of SkillLink <ArrowRight size={17} />
              </Link>
            </div>

            <div className="trust-points">
              <div className="trust-point">
                <ShieldCheck size={24} />
                <div>
                  <h3>Account verification</h3>
                  <p>Mobile number verification as part of registration.</p>
                </div>
              </div>
              <div className="trust-point">
                <BadgeCheck size={24} />
                <div>
                  <h3>Clear professional profiles</h3>
                  <p>Skills, experience and service information in one place.</p>
                </div>
              </div>
              <div className="trust-point">
                <Clock3 size={24} />
                <div>
                  <h3>Convenient service management</h3>
                  <p>Keep track of requests and conversations in your account.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section faq-section" id="faq">
          <div className="faq-intro">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              HAVE QUESTIONS?
            </div>
            <h2>A few things<br />you might want to know.</h2>
            <p className="section-description">
              Learn more about the platform and how SkillLink brings people
              and skills together.
            </p>
            <Link to="/register" className="text-link">
              Get started <ArrowUpRight size={17} />
            </Link>
          </div>

          <div className="faq-list">
            {faqs.map((faq, index) => (
              <details className="faq-item" key={faq.question} open={index === 0}>
                <summary>
                  <span>{faq.question}</span>
                  <ChevronDown size={19} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="final-cta">
          <div className="final-cta-decoration" />
          <div className="final-cta-content">
            <div className="eyebrow eyebrow-light">
              <span className="eyebrow-line" />
              YOUR NEXT CONNECTION STARTS HERE
            </div>
            <h2>Skills bring us together.<br /><span>Let's make it happen.</span></h2>
            <p>
              Whether you're looking for help or ready to offer your skills,
              there's room for you on SkillLink.
            </p>
            <div className="final-cta-actions">
              <Link to="/register" className="button button-gold">
                Create your account <ArrowRight size={17} />
              </Link>
              <Link to="/login" className="final-login-link">Already a member? Log in</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-column">
            <Link to="/" className="brand footer-brand">
              <span className="brand-mark">
                <span />
                <span />
                <span />
              </span>
              <span className="brand-name">Skill<span>Link</span></span>
            </Link>
            <p>
              Where Skills Meet Opportunities.
              Connecting people and skilled professionals through meaningful
              local opportunities.
            </p>
          </div>

          <div className="footer-column">
            <h3>Explore</h3>
            <a href="#services">Services</a>
            <a href="#how-it-works">How it works</a>
            <a href="#about">About SkillLink</a>
            <a href="#faq">FAQs</a>
          </div>

          <div className="footer-column">
            <h3>Get started</h3>
            <Link to="/register">Create an account</Link>
            <Link to="/login">Log in</Link>
            <Link to="/register">Join as a professional</Link>
            <Link to="/register">Find a professional</Link>
          </div>

          <div className="footer-column footer-contact">
            <h3>Our vision</h3>
            <p>Starting in India, with a vision to connect skills and opportunities everywhere.</p>
            <span><MapPin size={15} /> India first</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} SkillLink by Team TheCore. All rights reserved.</p>
          <p>Where Skills Meet Opportunities.</p>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
