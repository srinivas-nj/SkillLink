import { AuthOrbit, PasswordField } from "./AuthVisuals";
import { authRequest } from "./authApi";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  UserRound,
  Wrench,
} from "lucide-react";

import "./CustomerRegistrationPage.css";
import "./AuthPremium.css";

export default function CustomerRegistrationPage() {
  const navigate = useNavigate();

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

    

    setBusy(true);

    try {
      const data = await authRequest("/register", {
        name: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.mobile,
        password: form.password,
        role: "customer",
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
    <main className="customer-register auth-premium">

      {/* HEADER */}

      <header className="cr-header">
        <Link to="/" className="cr-brand">
          <span className="cr-brand-mark">
            <Wrench size={18} />
          </span>

          <span>
            skill<span>link</span>
          </span>
        </Link>

        <div className="cr-header-label">
          <span />
          CUSTOMER REGISTRATION
        </div>

        <Link to="/register" className="cr-back-link">
          Back
        </Link>
      </header>

      {/* MAIN SECTION */}

      <section className="cr-main">

        {/* INTRODUCTION */}

        <div className="cr-intro">
          <div className="cr-eyebrow">
            <Sparkles size={14} />
            THE RIGHT HELP IS CLOSER.
          </div>

          <h1>
            Find the
            <br />
            right <em>hands.</em>
          </h1>

          <p>
            From everyday repairs to important projects,
            connect with skilled professionals who get
            the job done. Let's make your next task easier.
          </p>
          <AuthOrbit variant="profile" />

          <div className="cr-customer-card">
            <div className="cr-customer-icon">
              <UserRound size={21} />
            </div>

            <div className="cr-customer-info">
              <span>CREATING ACCOUNT AS</span>
              <strong>Customer</strong>
            </div>

            <ShieldCheck
              size={19}
              className="cr-card-check"
            />
          </div>

          <div className="cr-privacy">
            <ShieldCheck size={16} />
            <span>Your information is protected.</span>
          </div>
        </div>

        {/* REGISTRATION FORM */}

        <div className="cr-form-card">
          <div className="cr-form-heading">
            <div>
              <span className="cr-kicker">
                WELCOME TO SKILLLINK
              </span>

              <h2>Create your account</h2>

              <p>
                Just a few details to get you started.
              </p>
            </div>

            <div className="cr-shield">
              <ShieldCheck size={21} />
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="cr-fields">

              {/* FULL NAME */}

              <div className="cr-field">
                <label htmlFor="cr-fullname">
                  Full name
                </label>

                <input
                  id="cr-fullname"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>

              {/* MOBILE NUMBER */}

              <div className="cr-field">
                <label htmlFor="cr-mobile">
                  Mobile number
                </label>

                <div className="cr-phone">
                  <span>+91</span>

                  <input
                    id="cr-mobile"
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

              {/* EMAIL ADDRESS */}

              <div className="cr-field">
                <label htmlFor="cr-email">
                  Email address
                </label>

                <input
                  id="cr-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                />
              </div>

              {/* PASSWORD */}

              <div className="cr-field">
                <label htmlFor="cr-password">
                  Create password
                </label>

                <PasswordField
                  id="cr-password"
                  name="password"
                  
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </div>

              {/* CONFIRM PASSWORD */}

              <div className="cr-field">
                <label htmlFor="cr-confirm">
                  Confirm password
                </label>

                <PasswordField
                  id="cr-confirm"
                  name="confirmPassword"
                  
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            {/* ERROR MESSAGE */}

            {message && (
              <div className="cr-message" role="status">
                {message}
              </div>
            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit" disabled={busy}
              
              className="cr-submit"
            >
              <span>
                {busy
                  ? "Creating your account..."
                  : "Create account"}
              </span>

              <ArrowRight size={18} />
            </button>

            {/* DEVELOPMENT OTP INFORMATION */}

            <div className="cr-secure-caption">
              <ShieldCheck size={14} />

              Use a strong password to protect your account.
            </div>
          </form>

          {/* LOGIN LINK */}

          <div className="cr-form-footer">
            <span>Already have an account?</span>

            <Link to="/login">
              Sign in <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="cr-footer">
        <span>© 2026 SKILLLINK</span>
        <span>WHERE SKILLS MEET OPPORTUNITIES.</span>
      </footer>
    </main>
  );
}

