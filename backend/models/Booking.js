const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    serviceRequest: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceRequest", immutable: true },
    serviceApplication: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceApplication", immutable: true },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    professional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    customerName: String,

    professionalName: String,

    service: String,

    location: String,

    date: {
      type: String,
      required: true,
    },

    note: {
      type: String,
      required: true,
      maxlength: 2000,
    },

    // Professional price quotation
    quotedPrice: {
      type: Number,
      default: null,
      min: 1,
      max: 10000000,
      validate: {
        validator: function (value) {
          return value === null || Number.isSafeInteger(value);
        },
        message: "Quotation must be a valid whole rupee amount",
      },
    },

    quotationNote: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
    },

    // Final customer-approved service price
    price: {
      type: Number,
      default: null,
      min: 1,
      max: 10000000,
      validate: {
        validator: function (value) {
          return value === null || Number.isSafeInteger(value);
        },
        message: "Price must be a valid whole rupee amount",
      },
    },

    quotedAt: {
      type: Date,
      default: null,
    },

    quotationRespondedAt: {
      type: Date,
      default: null,
    },

    acceptedAt: {
      type: Date,
      default: null,
    },

    rejectedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Quoted",
        "Accepted",
        "Rejected",
        "Cancelled",
        "Completed",
      ],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);