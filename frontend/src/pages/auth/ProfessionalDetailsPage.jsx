import { AuthOrbit, PasswordField } from "./AuthVisuals";
import { authRequest } from "./authApi";

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import "./ProfessionalDetailsPage.css";
import "./AuthPremium.css";

export default function ProfessionalDetailsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const profession = location.state?.profession || "Professional";

  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    experience: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    about: "",
    password: "",
    confirmPassword: "",
    terms: false,
  });

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const updateField = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (busy) return;

    setMessage("");

    if (!form.fullName.trim()) {
      setMessage("Enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.mobile)) {
      setMessage("Enter a valid mobile number.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setMessage("Enter a valid email address.");
      return;
    }

    if (form.password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

        if (!/^\d{6}$/.test(form.pincode)) {
      setMessage("Enter a valid PIN code.");
      return;
    }

    if (!form.terms) {
      setMessage("Please accept the terms.");
      return;
    }

    setBusy(true);

    try {
      const data = await authRequest("/register", {
        name: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.mobile,
        password: form.password,
        role: "professional",
      });

      navigate(
        data.user.role === "customer"
          ? "/customer/dashboard"
          : "/professional/dashboard",
        { replace: true }
      );

    } catch (error) {
      setMessage(error.message || "Registration failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="professional-details-page auth-premium">
      <header className="details-header">
        <Link to="/" className="details-brand">
          <span className="details-brand-icon"><Wrench size={20} /></span>
          <span>skill<span>link</span><small>Â®</small></span>
        </Link>

        <div className="details-step">
          <span className="details-step-active" />
          <span className="details-step-active" />
          <span />
          <span>PROFILE SETUP</span>
        </div>

        <Link to="/register/professional" className="details-back">
          <ArrowLeft size={15} /> Change profession
        </Link>
      </header>

      <section className="details-main">
        <div className="details-heading">
          <div className="details-eyebrow">
            <span />
            PROFESSIONAL REGISTRATION
          </div>

          <h1>
            Let's build
            <br />
            your <em>profile.</em>
          </h1>

          <p>
            A great profile helps customers understand your skills
            and connect with you. Start with the details below.
          </p>
          <AuthOrbit variant="profile" />

          <div className="chosen-profession">
            <div className="chosen-profession-icon">
              <BriefcaseBusiness size={19} />
            </div>
            <div>
              <small>YOUR SELECTED PROFESSION</small>
              <strong>{profession}</strong>
            </div>
            <ShieldCheck size={19} />
          </div>

          <div className="details-security">
            <ShieldCheck size={18} />
            Your information is collected for your SkillLink profile.
          </div>
        </div>

        <form className="professional-form" onSubmit={handleSubmit}>
          <div className="form-top-heading">
            <div>
              <h2>Your details</h2>
              <p>Fill in the information to create your professional account.</p>
            </div>
            <span>* REQUIRED</span>
          </div>

          <div className="form-grid">
            <div className="form-field full-width">
              <label htmlFor="fullName">Full name <span>*</span></label>
              <input
                id="fullName"
                name="fullName"
                value={form.fullName}
                onChange={updateField}
                placeholder="Enter your full name"
                autoComplete="name"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="mobile">Mobile number <span>*</span></label>
              <div className="phone-input">
                <span>+91</span>
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.mobile}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      mobile: event.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                  placeholder="10-digit number"
                  autoComplete="tel-national"
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="email">Email address <span>*</span></label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                autoComplete="email" required
              />
            </div>

            <div className="form-field">
              <label htmlFor="experience">Years of experience <span>*</span></label>
              <select
                id="experience"
                name="experience"
                value={form.experience}
                onChange={updateField}
                required
              >
                <option value="">Select experience</option>
                <option>Less than 1 year</option>
                <option>1â€“2 years</option>
                <option>3â€“5 years</option>
                <option>6â€“10 years</option>
                <option>More than 10 years</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="city">City / Village <span>*</span></label>
              <input
                id="city"
                name="city"
                value={form.city}
                onChange={updateField}
                placeholder="Your city or village"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="district">District <span>*</span></label>
              <input
                id="district"
                name="district"
                value={form.district}
                onChange={updateField}
                placeholder="Your district"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="state">State <span>*</span></label>
              <select
                id="state"
                name="state"
                value={form.state}
                onChange={updateField}
                required
              >
                <option value="">Select state</option>
                <option>Andhra Pradesh</option>
                <option>Telangana</option>
                <option>Karnataka</option>
                <option>Tamil Nadu</option>
                <option>Kerala</option>
                <option>Maharashtra</option>
                <option>Delhi</option>
                <option>Other</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="pincode">PIN code <span>*</span></label>
              <input
                id="pincode"
                name="pincode"
                inputMode="numeric"
                maxLength={6}
                value={form.pincode}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    pincode: event.target.value.replace(/\D/g, "").slice(0, 6),
                  }))
                }
                placeholder="6-digit PIN code"
                required
              />
            </div>

            <div className="form-field full-width">
              <label htmlFor="about">About your work <span>*</span></label>
              <textarea
                id="about"
                name="about"
                value={form.about}
                onChange={updateField}
                placeholder="Briefly describe your skills and services..."
                rows={3}
                maxLength={500}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="password">Create password <span>*</span></label>
              <PasswordField
                id="password"
                name="password"
                
                value={form.password}
                onChange={updateField}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword">Confirm password <span>*</span></label>
              <PasswordField
                id="confirmPassword"
                name="confirmPassword"
                
                value={form.confirmPassword}
                onChange={updateField}
                placeholder="Enter password again"
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          <label className="terms-checkbox">
            <input
              type="checkbox"
              name="terms"
              checked={form.terms}
              onChange={updateField}
            />
            <span>
              I agree to SkillLink's <a href="#terms">Terms of Service</a> and
              <a href="#privacy"> Privacy Policy</a>.
            </span>
          </label>

          {message && (
            <div className="form-feedback" role="status">
              {message}
            </div>
          )}

          <button type="submit" disabled={busy} className="details-submit">
            {busy ? "Creating account..." : "Create account"}
            <ArrowRight size={18} />
          </button>

          <p className="form-bottom-note">
            Create your account to access your dashboard.
          </p>
        </form>
      </section>

      <footer className="details-footer">
        <span>SKILLLINK — WHERE SKILLS MEET OPPORTUNITIES.</span>
        <span>© 2026 SKILLLINK</span>
      </footer>
    </main>
  );
}



