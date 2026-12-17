const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    professional: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
      immutable: true,
    },

    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    lastMessageText: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },

    lastMessageAt: {
      type: Date,
      default: null,
    },

    customerUnreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    professionalUnreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

/* =========================================
   PREVENT DUPLICATE CONVERSATIONS
========================================= */

conversationSchema.index(
  {
    customer: 1,
    professional: 1,
  },
  {
    unique: true,
  }
);

/* =========================================
   OPTIMIZE CONVERSATION HISTORY
========================================= */

conversationSchema.index({
  customer: 1,
  lastMessageAt: -1,
});

conversationSchema.index({
  professional: 1,
  lastMessageAt: -1,
});

/* =========================================
   EXPORT MODEL
========================================= */

module.exports = mongoose.model(
  "Conversation",
  conversationSchema
);
