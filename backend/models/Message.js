const mongoose = require("mongoose");

/* =========================================
   MESSAGE SCHEMA
========================================= */

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      immutable: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },

    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },

    messageType: {
      type: String,
      enum: ["text"],
      default: "text",
    },

    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },

    clientMessageId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      immutable: true,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/* =========================================
   CONVERSATION HISTORY INDEX
========================================= */

messageSchema.index({
  conversation: 1,
  createdAt: -1,
  _id: -1,
});

/* =========================================
   UNREAD MESSAGE INDEX
========================================= */

messageSchema.index({
  conversation: 1,
  receiver: 1,
  status: 1,
});

/* =========================================
   PREVENT DUPLICATE MESSAGES
========================================= */

messageSchema.index(
  {
    sender: 1,
    clientMessageId: 1,
  },
  {
    unique: true,
  }
);

/* =========================================
   EXPORT MODEL
========================================= */

module.exports = mongoose.model(
  "Message",
  messageSchema
);
