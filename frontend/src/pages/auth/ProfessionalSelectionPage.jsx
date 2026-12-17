import { AuthOrbit, PasswordField } from "./AuthVisuals";
import { useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";

import {
  ArrowRight,
  BriefcaseBusiness,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";

import { authRequest } from "./authApi";
import "./ProfessionalSelectionPage.css";
import "./AuthPremium.css";

export default function ProfessionalSelectionPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const profession = location.state?.profession;

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
  });

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (busy) return;

    setMessage("");

    if (!form.fullName.trim()) {
      setMessage("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setMessage("Enter a valid email address.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setMessage("Enter a valid 10-digit mobile number.");
      return;
    }

    if (form.password.length < 8) {
      setMessage(
        "Your password must contain at least 8 characters."
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage(
        "The passwords do not match. Please try again."
      );
      return;
    }

    setBusy(true);

    try {
      await authRequest("/register", {
        name: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.mobile,
        password: form.password,
        role: "professional",
        profession,
      });

      navigate("/professional/dashboard", {
        replace: true,
      });

    } catch (error) {
      setMessage(
        error.message || "Registration failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  if (!profession) {
    return (
      <Navigate
        to="/register/professional"
        replace
      />
    );
  }

  return (
    <main className="sl-register auth-premium">

      <header className="sl-register-header">

        <Link to="/" className="sl-brand">
          <span className="sl-brand-mark">
            <Wrench size={18} />
          </span>

          <span>
            skill<span>link</span><sup>®</sup>
          </span>
        </Link>

        <div className="sl-header-label">
          <span />
          PROFESSIONAL REGISTRATION
        </div>

        <Link
          to="/register/professional"
          className="sl-header-back"
        >
          Back
        </Link>

      </header>

      <section className="sl-register-content">

        <div className="sl-register-intro">

          <div className="sl-eyebrow">
            <Sparkles size={14} />
            YOUR SKILL. YOUR OPPORTUNITY.
          </div>

          <h1>
            Make your
            <br />
            skills <em>matter.</em>
          </h1>

          <p>
            Your next opportunity begins with a simple step.
            Create your account and become part of a community
            where skilled people find meaningful work.
          </p>
          <AuthOrbit variant="skills" />

          <div className="sl-profession-card">

            <div className="sl-profession-icon">
              <BriefcaseBusiness size={21} />
            </div>

            <div className="sl-profession-text">
              <span>REGISTERING AS</span>
              <strong>{profession}</strong>
            </div>

            <ShieldCheck
              size={19}
              className="sl-profession-check"
            />

          </div>

          <div className="sl-privacy-note">
            <ShieldCheck size={16} />
            <span>Your information is protected.</span>
          </div>

        </div>

        <div className="sl-form-card">

          <div className="sl-form-heading">

            <div>
              <span className="sl-form-kicker">
                WELCOME TO SKILLLINK
              </span>

              <h2>Create your account</h2>

              <p>Enter your details to get started.</p>
            </div>

            <div className="sl-form-shield">
              <ShieldCheck size={21} />
            </div>

          </div>

          <form onSubmit={handleSubmit}>

            <div className="sl-fields">

              <div className="sl-field">

                <label htmlFor="sl-fullname">
                  Full name
                </label>

                <input
                  id="sl-fullname"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />

              </div>

              <div className="sl-field">

                <label htmlFor="sl-email">
                  Email address
                </label>

                <input
                  id="sl-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                />

              </div>

              <div className="sl-field">

                <label htmlFor="sl-mobile">
                  Mobile number
                </label>

                <div className="sl-phone">

                  <span>+91</span>

                  <input
                    id="sl-mobile"
                    name="mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.mobile}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        mobile: event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      }))
                    }
                    placeholder="Enter your mobile number"
                    autoComplete="tel-national"
                    required
                  />

                </div>

              </div>

              <div className="sl-field">

                <label htmlFor="sl-password">
                  Create password
                </label>

                <PasswordField
                  id="sl-password"
                  name="password"
                  
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />

              </div>

              <div className="sl-field">

                <label htmlFor="sl-confirm-password">
                  Confirm password
                </label>

                <PasswordField
                  id="sl-confirm-password"
                  name="confirmPassword"
                  
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                />

              </div>

            </div>

            {message && (
              <div className="sl-form-message" role="status">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="sl-submit"
              disabled={busy}
            >
              <span>
                {busy
                  ? "Creating account..."
                  : "Create your account"}
              </span>

              <ArrowRight size={18} />
            </button>

            <div className="sl-secure-caption">
              <ShieldCheck size={14} />
              Your account information is protected.
            </div>

          </form>

          <div className="sl-form-footer">

            <span>Already have an account?</span>

            <Link to="/login">
              Sign in <ArrowRight size={13} />
            </Link>

          </div>

        </div>

      </section>

      <footer className="sl-register-footer">
        <span>© 2026 SKILLLINK</span>
        <span>WHERE SKILLS MEET OPPORTUNITIES.</span>
      </footer>

    </main>
  );
}