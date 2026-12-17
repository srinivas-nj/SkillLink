import { AuthOrbit, PasswordField } from "./AuthVisuals";

import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  CircleUserRound,
  MoveUpRight,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import "./RegisterPage.css";
import "./AuthPremium.css";

const RegisterPage = () => {
  return (
    <main className="account-selection auth-premium">
      <header className="selection-header">
        <Link to="/" className="selection-logo">
          <span className="selection-logo-icon">
            <Wrench size={20} />
          </span>
          <span>skill<span>link</span><small>®</small></span>
        </Link>

        <div className="header-center">
          <span className="header-line" />
          <span>THE BEGINNING OF SOMETHING GOOD</span>
        </div>

        <Link to="/" className="selection-back">
          <ArrowLeft size={15} />
          <span>Back to website</span>
        </Link>
      </header>

      <section className="selection-main">
        <div className="selection-intro">
          <div className="intro-topline">
            <span className="intro-dot" />
            <span>CREATE YOUR ACCOUNT</span>
            <span className="intro-step"></span>
          </div>

          <h1>
            Your next
            <br />
            chapter
            <br />
            <span>starts here.</span>
          </h1>

          <p className="intro-description">
            Great work begins with the right connection.
            Tell us what brings you to SkillLink, and
            we'll take you from there.
          </p>
          <AuthOrbit variant="paths" />

          <div className="intro-bottom">
            <div className="intro-ornament">
              <div className="ornament-circle">
                <Sparkles size={19} />
              </div>
              <div className="ornament-text">
                <strong>One community.</strong>
                <span>Endless possibilities.</span>
              </div>
            </div>

            <span className="intro-index"></span>
          </div>
        </div>

        <div className="selection-options">
          <div className="options-heading">
            <span>CHOOSE YOUR PATH</span>
            <span className="options-indicator">SELECT ONE</span>
          </div>

          <Link to="/register/customer" className="path-option customer-option">
            <div className="path-number"></div>

            <div className="path-content">
              <div className="path-icon customer-path-icon">
                <CircleUserRound size={25} strokeWidth={1.6} />
              </div>

              <span className="path-kicker">FOR CUSTOMERS</span>
              <h2>Find the right hands.</h2>
              <p>
                Looking for someone who knows how to get
                the job done? Discover skilled professionals
                and bring your next project to life.
              </p>

              <div className="path-benefits">
                <span><Check size={14} /> Discover local talent</span>
                <span><Check size={14} /> Connect with professionals</span>
              </div>
            </div>

            <div className="path-action">
              <ArrowUpRight size={22} />
            </div>
          </Link>

          <Link
            to="/register/professional"
            className="path-option professional-option"
          >
            <div className="path-number"></div>

            <div className="path-content">
              <div className="path-icon professional-path-icon">
                <BriefcaseBusiness size={25} strokeWidth={1.6} />
              </div>

              <span className="path-kicker">FOR PROFESSIONALS</span>
              <h2>Make your skills matter.</h2>
              <p>
                You've got the skill. Now find the opportunity.
                Showcase your expertise and connect with
                people who need what you do best.
              </p>

              <div className="path-benefits">
                <span><Check size={14} /> Build your profile</span>
                <span><Check size={14} /> Find new opportunities</span>
              </div>
            </div>

            <div className="path-action">
              <ArrowUpRight size={22} />
            </div>
          </Link>

          <div className="selection-footnote">
            <ShieldCheck size={16} />
            <span>Your account. Your choice. Your opportunities.</span>
          </div>
        </div>
      </section>

      <footer className="selection-footer">
        <div className="footer-brand-line">
          <span>SKILLLINK</span>
          <span className="footer-divider" />
          <span>WHERE SKILLS MEET OPPORTUNITIES.</span>
        </div>

        <div className="footer-signin">
          Already part of SkillLink?
          <Link to="/login">Sign in <MoveUpRight size={13} /></Link>
        </div>

        <span className="footer-year">© 2026</span>
      </footer>
    </main>
  );
};

export default RegisterPage;
