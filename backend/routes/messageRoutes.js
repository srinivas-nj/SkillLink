const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
  protect,
  authorize,
} = require("../middleware/authMiddleware");

const {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
  markDelivered,
  markRead,
} = require("../controllers/messageController");

const router = express.Router();

/* =========================================
   PREVENT CACHING PRIVATE MESSAGES
========================================= */

router.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

/* =========================================
   AUTHENTICATION AND AUTHORIZATION
========================================= */

router.use(protect);
router.use(authorize("customer", "professional"));

/* =========================================
   RATE LIMITING
========================================= */

const conversationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: {
    success: false,
    message: "Too many conversation requests. Please try again shortly.",
  },
});

const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: {
    success: false,
    message: "Too many messages. Please wait before sending again.",
  },
});

const readLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: {
    success: false,
    message: "Too many messaging requests. Please try again shortly.",
  },
});

/* =========================================
   CONVERSATION ROUTES
========================================= */

// Create or open a private conversation.
router.post(
  "/conversations",
  conversationLimiter,
  createConversation
);

// Retrieve authenticated user's conversations.
router.get(
  "/conversations",
  readLimiter,
  getConversations
);

/* =========================================
   MESSAGE ROUTES
========================================= */

// Retrieve conversation message history.
router.get(
  "/conversations/:conversationId/messages",
  readLimiter,
  getMessages
);

// Send and permanently store a message.
router.post(
  "/conversations/:conversationId/messages",
  messageLimiter,
  sendMessage
);

/* =========================================
   DELIVERY AND READ RECEIPTS
========================================= */

// Mark an individual message as delivered.
router.patch(
  "/messages/:messageId/delivered",
  readLimiter,
  markDelivered
);

// Mark conversation messages as read.
router.patch(
  "/conversations/:conversationId/read",
  readLimiter,
  markRead
);

/* =========================================
   EXPORT ROUTER
========================================= */

module.exports = router;
