const mongoose = require("mongoose");

// REUSABLE SCHEMA FIELD HELPERS

const str = (max = 250) => ({
  type: String,
  trim: true,
  default: "",
  maxlength: max
});

const image = () => ({
  type: String,
  default: "",
  maxlength: 700000
});

const entry = (fields) =>
  new mongoose.Schema(fields, {
    _id: false
  });

// USER SCHEMA

const userSchema = new mongoose.Schema(
  {
    // BASIC ACCOUNT INFORMATION

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    phone: str(10),

    password: {
      type: String,
      required: true,
      select: false
    },

    role: {
      type: String,
      enum: ["customer", "professional"],
      required: true
    },

    isVerified: {
      type: Boolean,
      default: false
    },

    suspended: { type: Boolean, default: false },
    sessionVersion: { type: Number, default: 0 },
    suspensionReason: str(500),
    adminActivity: { type: [new mongoose.Schema({ admin: String, action: String, reason: String, at: Date }, { _id: false })], default: [] },

    // PROFESSIONAL INFORMATION

    profession: str(),

    experience: {
      type: Number,
      min: 0,
      default: 0
    },

    experienceBand: str(40),

    about: str(1000),

    skills: {
      type: [String],
      default: []
    },

    availability: {
      type: String,
      enum: ["available", "busy", "unavailable"],
      default: "available"
    },

    // LOCATION INFORMATION

    address: str(),

    city: str(),

    district: str(),

    state: str(),

    pincode: str(6),

    location: str(),

    // PROFILE INFORMATION

    profilePhoto: image(),

    cover: image(),

    gender: str(40),

    dob: str(10),

    // CUSTOMER SERVICE PREFERENCES

    categories: {
      type: [String],
      default: []
    },

    // CUSTOMER SAVED ADDRESSES

    addresses: {
      type: [
        entry({
          id: Number,
          type: str(40),
          street: str(),
          city: str(),
          state: str(),
          pincode: str(6)
        })
      ],
      default: []
    },

    // NOTIFICATION PREFERENCES

    notifications: {
      bookings: {
        type: Boolean,
        default: true
      },

      messages: {
        type: Boolean,
        default: true
      },

      offers: {
        type: Boolean,
        default: false
      },

      reminders: {
        type: Boolean,
        default: true
      }
    },

    professionalPreferences: {
      jobNotifications: { type: Boolean, default: true },
      profileRecommendations: { type: Boolean, default: true }
    },

    // PROFESSIONAL WORK EXPERIENCE

    work: {
      type: [
        entry({
          title: str(),
          company: str(),
          duration: str(),
          description: str(1000)
        })
      ],
      default: []
    },

    // PROFESSIONAL CERTIFICATIONS

    certificates: {
      type: [
        entry({
          certificate: str(),
          organization: str(),
          year: str(4)
        })
      ],
      default: []
    },

    // PROFESSIONAL PORTFOLIO GALLERY

    gallery: {
      type: [String],
      default: []
    },

    // PROFESSIONAL PERFORMANCE

    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },

    totalReviews: {
      type: Number,
      min: 0,
      default: 0
    },

    completedJobs: {
      type: Number,
      min: 0,
      default: 0
    },

    totalEarnings: {
      type: Number,
      min: 0,
      default: 0
    }
  },

  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);