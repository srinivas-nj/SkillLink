const express = require("express");
const mongoose = require("mongoose");

const ServiceRequest = require("../models/ServiceRequest");
const Booking = require("../models/Booking");
const User = require("../models/User");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const { notifyBooking } = require("../services/notificationService");
const router = express.Router();

// Prevent stale booking responses
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

/* =========================================
   FORMAT BOOKING
========================================= */

function formatBooking(booking) {
  return {
    id: String(booking._id),
    serviceRequestId: booking.serviceRequest ? String(booking.serviceRequest) : null,
    customerId: String(booking.customer),
    professionalId: String(booking.professional),

    customer: booking.customerName,
    professional: booking.professionalName,

    service: booking.service,
    location: booking.location,
    date: booking.date,
    note: booking.note,

    quotedPrice: booking.quotedPrice ?? null,
    quotationNote: booking.quotationNote || "",
    currency: booking.currency || "INR",

    price: booking.price ?? null,

    status: booking.status,

    quotedAt: booking.quotedAt ?? null,
    quotationRespondedAt:
      booking.quotationRespondedAt ?? null,

    acceptedAt: booking.acceptedAt ?? null,
    rejectedAt: booking.rejectedAt ?? null,
    cancelledAt: booking.cancelledAt ?? null,
    completedAt: booking.completedAt ?? null,

    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

/* =========================================
   CREATE BOOKING — CUSTOMER
========================================= */

router.post(
  "/",
  protect,
  authorize("customer"),
  async (req, res) => {
    try {
      const { professionalId, date, note } =
        req.body || {};

      if (
        typeof professionalId !== "string" ||
        !mongoose.isValidObjectId(professionalId) ||
        typeof date !== "string" ||
        typeof note !== "string" ||
        !note.trim() ||
        note.length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter valid booking details.",
        });
      }

      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());

      const appointment = new Date(
        `${date}T00:00:00Z`
      );

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(appointment.getTime()) ||
        appointment.toISOString().slice(0, 10) !== date ||
        date < today
      ) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid appointment date.",
        });
      }

      const professional = await User.findOne({
        _id: professionalId,
        role: "professional", suspended: {$ne:true},
      });

      if (!professional || !professional.profession) {
        return res.status(404).json({
          success: false,
          message: "Professional not found.",
        });
      }

      if (professional.availability !== "available") {
        return res.status(400).json({
          success: false,
          message:
            "This professional is currently unavailable.",
        });
      }

      const existingBooking = await Booking.findOne({
        customer: req.user._id,
        professional: professional._id,
        date,
        status: {
          $in: ["Pending", "Quoted", "Accepted"],
        },
      });

      if (existingBooking) {
        return res.status(409).json({
          success: false,
          message:
            "You already have an active booking with this professional on this date.",
        });
      }

      const booking = await Booking.create({
        customer: req.user._id,
        professional: professional._id,

        customerName: req.user.name,
        professionalName: professional.name,

        service: professional.profession,

        location:
          req.user.location ||
          [
            req.user.city,
            req.user.district,
            req.user.state,
          ]
            .filter(Boolean)
            .join(", ") ||
          req.user.address ||
          "Location not specified",

        date,
        note: note.trim(),

        quotedPrice: null,
        quotationNote: "",
        currency: "INR",
        price: null,

        status: "Pending",
      });

      await notifyBooking(req, booking, "created", booking.professional, "New booking request", `${booking.customerName} requested ${booking.service} on ${booking.date}.`);
      return res.status(201).json({
        success: true,
        message: "Booking request sent successfully.",
        booking: formatBooking(booking),
      });
    } catch (error) {
      console.error(
        "Create booking error:",
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Unable to create booking.",
      });
    }
  }
);

/* =========================================
   GET MY BOOKINGS
========================================= */

router.get(
  "/",
  protect,
  authorize("customer", "professional"),
  async (req, res) => {
    try {
      const filter =
        req.user.role === "customer"
          ? { customer: req.user._id }
          : { professional: req.user._id };

      const bookings = await Booking.find(filter)
        .sort({ updatedAt: -1, createdAt: -1, _id: -1 });

      return res.status(200).json({
        success: true,
        bookings: bookings.map(formatBooking),
      });
    } catch (error) {
      console.error(
        "Get bookings error:",
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Unable to load bookings.",
      });
    }
  }
);

/* =========================================
   SUBMIT QUOTATION — PROFESSIONAL
========================================= */

router.patch(
  "/:id/quote",
  protect,
  authorize("professional"),
  async (req, res) => {
    try {
      const { id } = req.params;

      const {
        quotedPrice,
        quotationNote = "",
      } = req.body || {};

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
      }

      if (
        typeof quotedPrice !== "number" ||
        !Number.isSafeInteger(quotedPrice) ||
        quotedPrice < 1 ||
        quotedPrice > 10000000
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Enter a valid quotation between ₹1 and ₹1 crore in whole rupees.",
        });
      }

      if (
        typeof quotationNote !== "string" ||
        quotationNote.length > 2000
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid quotation description.",
        });
      }

      const booking = await Booking.findOne({
        _id: id,
        professional: req.user._id,
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (booking.status !== "Pending") {
        return res.status(409).json({
          success: false,
          message:
            "A quotation can only be submitted for a pending booking.",
        });
      }

      const updatedBooking =
        await Booking.findOneAndUpdate(
          {
            _id: id,
            professional: req.user._id,
            status: "Pending",
          },
          {
            $set: {
              quotedPrice,
              quotationNote: quotationNote.trim(),
              currency: "INR",
              price: null,
              quotedAt: new Date(),
              quotationRespondedAt: null,
              status: "Quoted",
            },
          },
          {
            returnDocument: "after",
            runValidators: true,
          }
        );

      if (!updatedBooking) {
        return res.status(409).json({
          success: false,
          message:
            "Booking has changed. Please refresh and try again.",
        });
      }

      await notifyBooking(req, updatedBooking, "quoted", updatedBooking.customer, "New quotation", `${updatedBooking.professionalName} proposed ₹${updatedBooking.quotedPrice.toLocaleString("en-IN")} for ${updatedBooking.service}.`);
      return res.status(200).json({
        success: true,
        message: "Quotation sent successfully.",
        booking: formatBooking(updatedBooking),
      });
    } catch (error) {
      console.error(
        "Submit quotation error:",
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Unable to submit quotation.",
      });
    }
  }
);

/* =========================================
   RESPOND TO QUOTATION — CUSTOMER
========================================= */

router.patch(
  "/:id/quote/respond",
  protect,
  authorize("customer"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { decision } = req.body || {};

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
      }

      if (!["approve", "reject"].includes(decision)) {
        return res.status(400).json({
          success: false,
          message: "Invalid quotation decision.",
        });
      }

      const booking = await Booking.findOne({
        _id: id,
        customer: req.user._id,
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      if (booking.status !== "Quoted") {
        return res.status(409).json({
          success: false,
          message:
            "This booking does not have a pending quotation.",
        });
      }

      if (
        !Number.isSafeInteger(booking.quotedPrice) ||
        booking.quotedPrice < 1 ||
        booking.quotedPrice > 10000000
      ) {
        return res.status(400).json({
          success: false,
          message: "This quotation is invalid.",
        });
      }

      const now = new Date();

      const changes =
        decision === "approve"
          ? {
              status: "Accepted",
              price: booking.quotedPrice,
              acceptedAt: now,
              quotationRespondedAt: now,
            }
          : {
              status: "Rejected",
              price: null,
              rejectedAt: now,
              quotationRespondedAt: now,
            };

      const updatedBooking =
        await Booking.findOneAndUpdate(
          {
            _id: id,
            customer: req.user._id,
            status: "Quoted",
            quotedPrice: booking.quotedPrice,
          },
          {
            $set: changes,
          },
          {
            returnDocument: "after",
            runValidators: true,
          }
        );

      if (!updatedBooking) {
        return res.status(409).json({
          success: false,
          message:
            "Quotation has changed. Please refresh and try again.",
        });
      }

      await notifyBooking(req, updatedBooking, "quotation-" + decision, updatedBooking.professional, decision === "approve" ? "Quotation accepted" : "Quotation rejected", `${updatedBooking.customerName} ${decision === "approve" ? "accepted" : "rejected"} your quotation for ${updatedBooking.service}.`);
      return res.status(200).json({
        success: true,
        message:
          decision === "approve"
            ? "Quotation approved. Booking confirmed."
            : "Quotation rejected successfully.",
        booking: formatBooking(updatedBooking),
      });
    } catch (error) {
      console.error(
        "Quotation response error:",
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Unable to respond to quotation.",
      });
    }
  }
);

/* =========================================
   UPDATE BOOKING STATUS
========================================= */

router.patch(
  "/:id/status",
  protect,
  authorize("customer", "professional"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body || {};

      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid booking ID.",
        });
      }

      const allowedStatuses = [
        "Rejected",
        "Cancelled",
        "Completed",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid status. Booking acceptance requires customer quotation approval.",
        });
      }

      const ownership =
        req.user.role === "customer"
          ? { customer: req.user._id }
          : { professional: req.user._id };

      const booking = await Booking.findOne({
        _id: id,
        ...ownership,
      });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found.",
        });
      }

      const transitions = {
        customer: {
          Pending: ["Cancelled"],
          Quoted: ["Cancelled"],
          Accepted: ["Cancelled"],
        },

        professional: {
          Pending: ["Rejected"],
          Quoted: ["Cancelled"],
          Accepted: ["Completed", "Cancelled"],
        },
      };

      const permitted =
        transitions[req.user.role]?.[booking.status] ||
        [];

      if (!permitted.includes(status)) {
        return res.status(400).json({
          success: false,
          message:
            "This booking status change is not allowed.",
        });
      }

      const now = new Date();

      const changes = { status };

      if (status === "Rejected") {
        changes.rejectedAt = now;
      }

      if (status === "Cancelled") {
        changes.cancelledAt = now;
      }

      if (status === "Completed") {
        changes.completedAt = now;
      }

      const updatedBooking =
        await Booking.findOneAndUpdate(
          {
            _id: id,
            ...ownership,
            status: booking.status,
          },
          {
            $set: changes,
          },
          {
            returnDocument: "after",
            runValidators: true,
          }
        );

      if (!updatedBooking) {
        return res.status(409).json({
          success: false,
          message:
            "Booking has changed. Please refresh and try again.",
        });
      }

      if (status === "Rejected") {
        await notifyBooking(req, updatedBooking, "booking-rejected", updatedBooking.customer, "Booking rejected", `${updatedBooking.professionalName} declined your ${updatedBooking.service} booking.`);
      }
      if (updatedBooking.serviceRequest && ["Completed", "Cancelled"].includes(status)) {
        await ServiceRequest.updateOne({_id:updatedBooking.serviceRequest, customer:updatedBooking.customer, status:"Selected", selectedApplication:updatedBooking.serviceApplication}, {$set:{status}});
      }
      if (status === "Completed") {
        await notifyBooking(req, updatedBooking, "booking-completed", updatedBooking.customer, "Service completed successfully", `${updatedBooking.professionalName} has completed your ${updatedBooking.service} service.`);
      } else if (status === "Cancelled") {
        const byCustomer = req.user.role === "customer";
        await notifyBooking(req, updatedBooking, "booking-cancelled", byCustomer ? updatedBooking.professional : updatedBooking.customer, "Booking cancelled", `${byCustomer ? updatedBooking.customerName : updatedBooking.professionalName} cancelled your ${updatedBooking.service} booking.`);
      }
      return res.status(200).json({
        success: true,
        message:
          `Booking ${status.toLowerCase()} successfully.`,
        booking: formatBooking(updatedBooking),
      });
    } catch (error) {
      console.error(
        "Update booking error:",
        error.message
      );

      return res.status(500).json({
        success: false,
        message: "Unable to update booking.",
      });
    }
  }
);

module.exports = router;