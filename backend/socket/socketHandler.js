const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Conversation = require("../models/Conversation");

/* =========================================
   ONLINE USER TRACKING
========================================= */

const onlineUsers = new Map();

function validId(id) {
  return (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
}

function isUserOnline(userId) {
  return (onlineUsers.get(String(userId))?.size || 0) > 0;
}

function getCookie(cookieHeader, name) {
  if (typeof cookieHeader !== "string") return null;

  for (const item of cookieHeader.split(";")) {
    const separator = item.indexOf("=");

    if (separator === -1) continue;

    const key = item.slice(0, separator).trim();

    if (key === name) {
      return decodeURIComponent(
        item.slice(separator + 1).trim()
      );
    }
  }

  return null;
}

/* =========================================
   PRIVATE PRESENCE BROADCASTING
========================================= */

async function broadcastPresence(io, userId) {
  const conversations = await Conversation.find({
    $or: [
      { customer: userId },
      { professional: userId },
    ],
  }).select("customer professional");

  const recipients = new Set();

  for (const conversation of conversations) {
    const customerId = String(conversation.customer);
    const professionalId = String(conversation.professional);

    recipients.add(
      customerId === userId
        ? professionalId
        : customerId
    );
  }

  const payload = {
    userId,
    online: isUserOnline(userId),
  };

  for (const recipientId of recipients) {
    io.to(`user:${recipientId}`).emit(
      "presence:update",
      payload
    );
  }
}

/* =========================================
   SOCKET INITIALIZATION
========================================= */

function initializeSocket(io) {
  const allowedOrigin =
    process.env.CLIENT_URL || "http://localhost:5173";

  /* Authenticate every socket connection. */

  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;

      if (origin && origin !== allowedOrigin) {
        return next(new Error("Origin not allowed."));
      }

      const token = getCookie(
        socket.handshake.headers.cookie,
        "skilllink_token"
      );

      if (!token) {
        return next(new Error("Authentication required."));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET,
        {
          algorithms: ["HS256"],
        }
      );

      if (!validId(decoded.id)) {
        return next(new Error("Invalid session."));
      }

      const user = await User.findById(decoded.id)
        .select("_id role suspended sessionVersion");

      if (
        !user || user.suspended || (decoded.sessionVersion ?? 0) !== (user.sessionVersion ?? 0) ||
        !["customer", "professional"].includes(user.role)
      ) {
        return next(new Error("Messaging access denied."));
      }

      socket.data.userId = String(user._id);
      socket.data.role = user.role;
      socket.data.sessionVersion = decoded.sessionVersion ?? 0;
      socket.data.expiresAt = decoded.exp * 1000;

      if (!Number.isFinite(socket.data.expiresAt)) {
        return next(new Error("Invalid session expiry."));
      }

      return next();
    } catch (error) {
      return next(new Error("Invalid or expired session."));
    }
  });

  /* =========================================
     HANDLE AUTHENTICATED CONNECTION
  ========================================= */

  io.on("connection", (socket) => {
    const userId = socket.data.userId;

    const wasOnline = isUserOnline(userId);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }

    onlineUsers.get(userId).add(socket.id);

    /* Private room assigned by the server. */

    socket.join(`user:${userId}`);

    const typingSessions = new Map();

    let eventWindowStarted = Date.now();
    let eventCount = 0;

    function allowEvent() {
      const now = Date.now();

      if (now - eventWindowStarted >= 10000) {
        eventWindowStarted = now;
        eventCount = 0;
      }

      eventCount += 1;

      return eventCount <= 50;
    }

    function reply(callback, payload) {
      if (typeof callback === "function") {
        callback(payload);
      }
    }

    function reportError(error) {
      console.error("Socket error:", error.message);
    }

    async function getOwnedConversation(conversationId) {
      if (!validId(conversationId)) return null;

      return Conversation.findOne({
        _id: conversationId,
        $or: [
          { customer: userId },
          { professional: userId },
        ],
      }).select("customer professional");
    }

    function getRecipient(conversation) {
      return String(conversation.customer) === userId
        ? String(conversation.professional)
        : String(conversation.customer);
    }

    /* Disconnect when the JWT expires. */

    const expiryTimer = setTimeout(() => {
      socket.disconnect(true);
    }, Math.max(0, socket.data.expiresAt - Date.now()));

    async function sessionValid() {
      const u = await User.findById(userId).select("suspended sessionVersion").lean();
      return !!u && !u.suspended && (u.sessionVersion ?? 0) === socket.data.sessionVersion;
    }
    sessionValid().then(ok=>{if(!ok)socket.disconnect(true)}).catch(()=>socket.disconnect(true));
    socket.use(async (packet, next) => {
      try { if (!(await sessionValid())) { socket.disconnect(true); return next(new Error("Session revoked")); } } catch { socket.disconnect(true); return next(new Error("Session unavailable")); }
      if (Date.now() >= socket.data.expiresAt) {
        socket.disconnect(true);
        return next(new Error("Session expired."));
      }

      if (!allowEvent()) {
        return next(new Error("Too many socket events."));
      }

      return next();
    });

    if (!wasOnline) {
      broadcastPresence(io, userId).catch(reportError);
    }

    socket.emit("socket:ready", {
      userId,
      online: true,
    });

    /* =========================================
       GET PARTICIPANT ONLINE STATUS
    ========================================= */

    socket.on("presence:get", async (payload, callback) => {
      try {
        const conversation = await getOwnedConversation(
          payload?.conversationId
        );

        if (!conversation) {
          return reply(callback, {
            success: false,
            message: "Conversation not found.",
          });
        }

        const recipientId = getRecipient(conversation);

        return reply(callback, {
          success: true,
          userId: recipientId,
          online: isUserOnline(recipientId),
        });
      } catch (error) {
        reportError(error);

        return reply(callback, {
          success: false,
          message: "Unable to retrieve presence.",
        });
      }
    });

    /* =========================================
       TYPING INDICATOR HELPERS
    ========================================= */

    function stopTyping(conversationId) {
      const session = typingSessions.get(conversationId);

      if (!session) return;

      clearTimeout(session.timer);

      typingSessions.delete(conversationId);

      io.to(`user:${session.recipientId}`).emit(
        "typing:update",
        {
          conversationId,
          userId,
          typing: false,
        }
      );
    }

    /* =========================================
       TYPING START / STOP
    ========================================= */

    socket.on("typing:set", async (payload, callback) => {
      try {
        const conversationId = payload?.conversationId;
        const typing = payload?.typing;

        if (
          !validId(conversationId) ||
          typeof typing !== "boolean"
        ) {
          return reply(callback, {
            success: false,
            message: "Invalid typing request.",
          });
        }

        const conversation = await getOwnedConversation(
          conversationId
        );

        if (!conversation || !socket.connected) {
          return reply(callback, {
            success: false,
            message: "Conversation not available.",
          });
        }

        const recipientId = getRecipient(conversation);

        if (!typing) {
          stopTyping(conversationId);

          return reply(callback, {
            success: true,
          });
        }

        const previous = typingSessions.get(conversationId);

        if (previous) {
          clearTimeout(previous.timer);
        }

        /* Automatically clear typing after 5 seconds. */

        const timer = setTimeout(() => {
          stopTyping(conversationId);
        }, 5000);

        typingSessions.set(conversationId, {
          recipientId,
          timer,
        });

        if (!previous) {
          io.to(`user:${recipientId}`).emit(
            "typing:update",
            {
              conversationId,
              userId,
              typing: true,
            }
          );
        }

        return reply(callback, {
          success: true,
        });
      } catch (error) {
        reportError(error);

        return reply(callback, {
          success: false,
          message: "Unable to update typing status.",
        });
      }
    });

    /* =========================================
       HANDLE SOCKET ERRORS
    ========================================= */

    socket.on("error", reportError);

    /* =========================================
       HANDLE DISCONNECTION
    ========================================= */

    socket.on("disconnect", () => {
      clearTimeout(expiryTimer);

      for (const conversationId of typingSessions.keys()) {
        stopTyping(conversationId);
      }

      const connections = onlineUsers.get(userId);

      if (connections) {
        connections.delete(socket.id);

        if (connections.size === 0) {
          onlineUsers.delete(userId);

          broadcastPresence(io, userId).catch(reportError);
        }
      }
    });
  });

  return io;
}

/* =========================================
   EXPORT SOCKET HANDLER
========================================= */

module.exports = {
  initializeSocket,
  isUserOnline,
};
