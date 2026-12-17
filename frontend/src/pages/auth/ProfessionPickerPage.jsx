import { AuthOrbit, PasswordField } from "./AuthVisuals";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowUpRight,
  Wrench,
  Zap,
  Droplets,
  Hammer,
  Paintbrush,
  Settings,
  Wind,
  Sparkles,
  Leaf,
  BrickWall,
  Refrigerator,
} from "lucide-react";

import "./ProfessionPickerPage.css";
import "./AuthPremium.css";

const professions = [
  {
    name: "Electrician",
    description: "Wiring, repairs & installations",
    icon: Zap,
  },
  {
    name: "Plumber",
    description: "Pipes, taps & water systems",
    icon: Droplets,
  },
  {
    name: "Carpenter",
    description: "Furniture & woodwork",
    icon: Hammer,
  },
  {
    name: "Painter",
    description: "Interior & exterior painting",
    icon: Paintbrush,
  },
  {
    name: "Mechanic",
    description: "Mechanical repairs & maintenance",
    icon: Settings,
  },
  {
    name: "AC Technician",
    description: "Cooling systems & servicing",
    icon: Wind,
  },
  {
    name: "Cleaning Professional",
    description: "Home & workplace cleaning",
    icon: Sparkles,
  },
  {
    name: "Mason",
    description: "Construction & masonry work",
    icon: BrickWall,
  },
  {
    name: "Gardener",
    description: "Gardens & landscaping",
    icon: Leaf,
  },
  {
    name: "Appliance Repair",
    description: "Home appliance servicing",
    icon: Refrigerator,
  },
];

export default function ProfessionPickerPage() {
  const navigate = useNavigate();

  const selectProfession = (profession) => {
    navigate("/register/professional/account", {
      state: { profession },
    });
  };

  return (
    <main className="pp-page auth-premium">

      <header className="pp-header">
        <Link to="/" className="pp-brand">
          <span className="pp-brand-icon">
            <Wrench size={19} />
          </span>

          <span>
            skill<span>link</span><sup>®</sup>
          </span>
        </Link>

        <span className="pp-header-label">
          PROFESSIONAL REGISTRATION
        </span>

        <Link to="/register" className="pp-back">
          <ArrowLeft size={15} />
          Back
        </Link>
      </header>

      <section className="pp-main">

        <div className="pp-intro">
          <div className="pp-eyebrow">
            <Sparkles size={14} />
            YOUR SKILL. YOUR OPPORTUNITY.
          </div>

          <h1>
            Select your <em>profession.</em>
          </h1>

          <p>
            Choose your profession and take the first step
            towards new opportunities.
          </p>
          <AuthOrbit variant="skills" />
        </div>

        <div className="pp-grid">
          {professions.map((profession) => {
            const Icon = profession.icon;

            return (
              <button
                type="button"
                key={profession.name}
                className="pp-card"
                onClick={() =>
                  selectProfession(profession.name)
                }
              >
                <span className="pp-card-icon">
                  <Icon size={23} strokeWidth={1.6} />
                </span>

                <div className="pp-card-content">
                  <h2>{profession.name}</h2>
                  <p>{profession.description}</p>
                </div>

                <ArrowUpRight
                  size={18}
                  className="pp-card-arrow"
                />
              </button>
            );
          })}
        </div>

        <div className="pp-signin">
          Already have an account?
          <Link to="/login">Sign in</Link>
        </div>

      </section>

      <footer className="pp-footer">
        <span>© 2026 SKILLLINK</span>
        <span>WHERE SKILLS MEET OPPORTUNITIES.</span>
      </footer>

    </main>
  );
}