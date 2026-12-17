import { AuthOrbit, PasswordField } from "./AuthVisuals";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Wrench,
  Sparkles,
  Mail,
} from "lucide-react";

import { authRequest } from "./authApi";
import "./CustomerRegistrationPage.css";
import "./AuthPremium.css";

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();

    if (busy) return;

    setMessage("");
    setBusy(true);

    try {
      const data = await authRequest("/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      navigate(
        data.user.role === "customer"
          ? "/customer/dashboard"
          : "/professional/dashboard",
        { replace: true }
      );

    } catch (error) {
      setMessage(error.message || "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="customer-register auth-premium auth-login">
      <header className="cr-header">
        <Link to="/" className="cr-brand">
          <span className="cr-brand-mark">
            <Wrench size={18} />
          </span>
          <span>skill<span>link</span></span>
        </Link>

        <div className="cr-header-label">
          <span />
          ACCOUNT LOGIN
        </div>

        <Link to="/" className="cr-back-link">
          Back to home
        </Link>
      </header>

      <section className="cr-main">
        <div className="cr-intro">
          <div className="cr-eyebrow">
            <Sparkles size={14} />
            WELCOME BACK
          </div>

          <h1>
            Good work begins
            <br />
            <em>with connection.</em>
          </h1>

          <p>
            Sign in to your SkillLink account and
            find trusted professionals or connect with new customers.
          </p>
          <AuthOrbit variant="connection" />

          <div className="cr-privacy">
            <ShieldCheck size={16} />
            Secure account authentication.
          </div>
        </div>

        <div className="cr-form-card">
          <div className="cr-form-heading">
            <div>
              <span className="cr-kicker">
                SKILLLINK ACCOUNT
              </span>
              <h2>Sign in to SkillLink.</h2>
              <p>Enter your account credentials.</p>
            </div>

            <div className="cr-shield">
              <ShieldCheck size={21} />
            </div>
          </div>

          <form onSubmit={handleLogin}>
            <div className="cr-fields">
              <div className="cr-field">
                <label htmlFor="login-email">
                  Email address
                </label>

                <div className="auth-login-email auth-icon-input">
                <Mail className="auth-input-icon" size={18} aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
                </div>
              </div>

              <div className="cr-field">
                <label htmlFor="login-password">
                  Password
                </label>

                <PasswordField
                  leadingIcon
                  id="login-password"
                  
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>

            {message && (
              <div className="cr-message" role="alert">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="cr-submit"
              disabled={busy}
            >
              <span>
                {busy ? "Signing in..." : "Enter SkillLink"}
              </span>
              <ArrowRight size={18} />
            </button>
          </form>

          <div className="cr-form-footer">
            <span>New to SkillLink?</span>
            <Link to="/register">
              Create account <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="cr-footer">
        <span>2026 SKILLLINK</span>
        <span>DESIGNED BY TEAM THECORE</span>
      </footer>
    </main>
  );
}
