const {notifyMessage}=require("../services/notificationService");
const mongoose = require("mongoose");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const User = require("../models/User");

/* =========================================
   HELPERS
========================================= */

function fail(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

function validId(id) {
  return (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
  );
}

function participantFilter(userId) {
  return {
    $or: [
      { customer: userId },
      { professional: userId },
    ],
  };
}

async function findConversation(id, userId) {
  if (!validId(id)) return null;

  return Conversation.findOne({
    _id: id,
    ...participantFilter(userId),
  });
}

function formatMessage(message) {
  return {
    id: String(message._id),
    conversationId: String(message.conversation),
    senderId: String(message.sender),
    receiverId: String(message.receiver),
    text: message.text,
    messageType: message.messageType,
    status: message.status,
    clientMessageId: message.clientMessageId,
    deliveredAt: message.deliveredAt,
    readAt: message.readAt,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
  };
}

function formatUser(user) {
  if (!user) return null;

  return {
    id: String(user._id),
    name: user.name,
    role: user.role,
    profession: user.profession || "",
    profilePhoto: user.profilePhoto || "",
  };
}

async function formatConversation(conversation, userId) {
  const populated = await conversation.populate([
    {
      path: "customer",
      select: "name role profession profilePhoto",
    },
    {
      path: "professional",
      select: "name role profession profilePhoto",
    },
  ]);

  const isCustomer =
    String(populated.customer?._id) === String(userId);

  const unreadCount = await Message.countDocuments({
    conversation: populated._id,
    receiver: userId,
    status: { $ne: "read" },
  });

  return {
    id: String(populated._id),
    customer: formatUser(populated.customer),
    professional: formatUser(populated.professional),

    participant: formatUser(
      isCustomer
        ? populated.professional
        : populated.customer
    ),

    lastMessageText: populated.lastMessageText,
    lastMessageAt: populated.lastMessageAt,
    unreadCount,
    createdAt: populated.createdAt,
    updatedAt: populated.updatedAt,
  };
}

function emitToUser(req, userId, event, payload) {
  const io = req.app.get("io");

  if (io) {
    io.to(`user:${String(userId)}`).emit(event, payload);
  }
}

function emitToParticipants(req, conversation, event, payload) {
  emitToUser(req, conversation.customer, event, payload);
  emitToUser(req, conversation.professional, event, payload);
}

function handleError(res, error) {
  console.error("Messaging error:", error.message);

  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return fail(res, 400, "Invalid messaging details.");
  }

  return fail(res, 500, "Unable to complete messaging request.");
}

/* =========================================
   CREATE OR OPEN CONVERSATION
========================================= */

async function createConversation(req, res) {
  try {
    const userId = String(req.user._id);
    const { participantId } = req.body || {};

    if (!validId(participantId)) {
      return fail(res, 400, "Invalid participant.");
    }

    if (participantId.toLowerCase() === userId.toLowerCase()) {
      return fail(res, 400, "You cannot message yourself.");
    }

    if (!["customer", "professional"].includes(req.user.role)) {
      return fail(res, 403, "Messaging access denied.");
    }

    const participant = await User.findOne({_id:participantId,suspended:{$ne:true}})
      .select("name role profession profilePhoto");

    if (!participant) {
      return fail(res, 404, "Participant not found.");
    }

    const expectedRole =
      req.user.role === "customer"
        ? "professional"
        : "customer";

    if (participant.role !== expectedRole) {
      return fail(
        res,
        403,
        "Conversations must be between a customer and a professional."
      );
    }

    const customer =
      req.user.role === "customer"
        ? userId
        : participantId;

    const professional =
      req.user.role === "professional"
        ? userId
        : participantId;

    const pair = { customer, professional };

    let conversation;

    try {
      conversation = await Conversation.findOneAndUpdate(
        pair,
        {
          $setOnInsert: pair,
        },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;

      conversation = await Conversation.findOne(pair);

      if (!conversation) throw error;
    }

    const result = await formatConversation(
      conversation,
      userId
    );

    return res.json({
      success: true,
      conversation: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   GET USER CONVERSATIONS
========================================= */

async function getConversations(req, res) {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find(
      participantFilter(userId)
    ).sort({
      lastMessageAt: -1,
      updatedAt: -1,
      _id: -1,
    });

    const result = await Promise.all(
      conversations.map((conversation) =>
        formatConversation(conversation, userId)
      )
    );

    return res.json({
      success: true,
      conversations: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   GET CONVERSATION MESSAGE HISTORY
========================================= */

async function getMessages(req, res) {
  try {
    const { conversationId } = req.params;

    const conversation = await findConversation(
      conversationId,
      req.user._id
    );

    if (!conversation) {
      return fail(res, 404, "Conversation not found.");
    }

    const requestedLimit = Number(req.query.limit || 50);

    const limit = Number.isSafeInteger(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 100)
      : 50;

    const filter = {
      conversation: conversation._id,
    };

    if (req.query.before) {
      if (!validId(req.query.before)) {
        return fail(res, 400, "Invalid message cursor.");
      }

      const cursor = await Message.findOne({
        _id: req.query.before,
        conversation: conversation._id,
      }).select("createdAt");

      if (!cursor) {
        return fail(res, 400, "Invalid message cursor.");
      }

      filter.$or = [
        {
          createdAt: { $lt: cursor.createdAt },
        },
        {
          createdAt: cursor.createdAt,
          _id: { $lt: cursor._id },
        },
      ];
    }

    const records = await Message.find(filter)
      .sort({
        createdAt: -1,
        _id: -1,
      })
      .limit(limit + 1);

    const hasMore = records.length > limit;
    const messages = records.slice(0, limit);

    const nextCursor =
      hasMore && messages.length
        ? String(messages[messages.length - 1]._id)
        : null;

    return res.json({
      success: true,
      messages: messages.reverse().map(formatMessage),
      hasMore,
      nextCursor,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   SEND AND STORE MESSAGE
========================================= */

async function sendMessage(req, res) {
  try {
    const userId = String(req.user._id);

    const { conversationId } = req.params;
    const { text, clientMessageId } = req.body || {};

    if (
      typeof text !== "string" ||
      !text.trim() ||
      text.trim().length > 2000
    ) {
      return fail(
        res,
        400,
        "Message must contain 1 to 2000 characters."
      );
    }

    if (
      typeof clientMessageId !== "string" ||
      !clientMessageId.trim() ||
      clientMessageId.length > 100
    ) {
      return fail(res, 400, "Invalid client message ID.");
    }

    const conversation = await findConversation(
      conversationId,
      userId
    );

    if (!conversation) {
      return fail(res, 404, "Conversation not found.");
    }

    const isCustomer =
      String(conversation.customer) === userId;

    const receiverId = isCustomer
      ? conversation.professional
      : conversation.customer;

    const messageId = clientMessageId.trim();
    const messageText = text.trim();

    let message;
    let duplicate = false;

    try {
      message = await Message.create({
        conversation: conversation._id,
        sender: userId,
        receiver: receiverId,
        text: messageText,
        messageType: "text",
        clientMessageId: messageId,
        status: "sent",
      });
    } catch (error) {
      if (error.code !== 11000) throw error;

      message = await Message.findOne({
        sender: userId,
        clientMessageId: messageId,
      });

      if (
        !message ||
        String(message.conversation) !==
          String(conversation._id) ||
        message.text !== messageText
      ) {
        return fail(res, 409, "Message ID already in use.");
      }

      duplicate = true;
    }

    /* Update preview without replacing a newer message. */

    await Conversation.updateOne(
      {
        _id: conversation._id,
        $or: [
          { lastMessageAt: null },
          { lastMessageAt: { $lt: message.createdAt } },
          {
            lastMessageAt: message.createdAt,
            lastMessage: { $lt: message._id },
          },
        ],
      },
      {
        $set: {
          lastMessage: message._id,
          lastMessageText: message.text,
          lastMessageAt: message.createdAt,
        },
      }
    );

    const result = formatMessage(message);

    emitToParticipants(
      req,
      conversation,
      "message:new",
      result
    );

    await notifyMessage(req,result);
    return res.status(duplicate ? 200 : 201).json({
      success: true,
      message: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   MARK MESSAGE AS DELIVERED
========================================= */

async function markDelivered(req, res) {
  try {
    const { messageId } = req.params;

    if (!validId(messageId)) {
      return fail(res, 400, "Invalid message ID.");
    }

    const message = await Message.findOne({
      _id: messageId,
      receiver: req.user._id,
    });

    if (!message) {
      return fail(res, 404, "Message not found.");
    }

    const conversation = await findConversation(
      String(message.conversation),
      req.user._id
    );

    if (!conversation) {
      return fail(res, 404, "Conversation not found.");
    }

    const updated = await Message.findOneAndUpdate(
      {
        _id: message._id,
        receiver: req.user._id,
        status: "sent",
      },
      {
        $set: {
          status: "delivered",
          deliveredAt: new Date(),
        },
      },
      {
        returnDocument: "after",
      }
    );

    const current =
      updated || await Message.findById(message._id);

    if (!current) {
      return fail(res, 404, "Message not found.");
    }

    const result = formatMessage(current);

    if (updated) {
      emitToParticipants(
        req,
        conversation,
        "message:status",
        result
      );
    }

    return res.json({
      success: true,
      message: result,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   MARK CONVERSATION MESSAGES AS READ
========================================= */

async function markRead(req, res) {
  try {
    const { conversationId } = req.params;
    const { throughMessageId } = req.body || {};
    const userId = req.user._id;

    const conversation = await findConversation(
      conversationId,
      userId
    );

    if (!conversation) {
      return fail(res, 404, "Conversation not found.");
    }

    if (!validId(throughMessageId)) {
      return fail(res, 400, "Invalid read cursor.");
    }

    const cursor = await Message.findOne({
      _id: throughMessageId,
      conversation: conversation._id,
    }).select("createdAt");

    if (!cursor) {
      return fail(res, 400, "Invalid read cursor.");
    }

    const now = new Date();

    const result = await Message.updateMany(
      {
        conversation: conversation._id,
        receiver: userId,
        status: { $ne: "read" },

        $or: [
          { createdAt: { $lt: cursor.createdAt } },
          {
            createdAt: cursor.createdAt,
            _id: { $lte: cursor._id },
          },
        ],
      },
      [
        {
          $set: {
            status: "read",
            readAt: now,
            deliveredAt: {
              $ifNull: ["$deliveredAt", now],
            },
            updatedAt: now,
          },
        },
      ], { updatePipeline: true }
    );

    const unreadCount = await Message.countDocuments({
      conversation: conversation._id,
      receiver: userId,
      status: { $ne: "read" },
    });

    const payload = {
      conversationId: String(conversation._id),
      readerId: String(userId),
      throughMessageId: String(cursor._id),
      throughCreatedAt: cursor.createdAt,
      readAt: now,
      updatedCount: result.modifiedCount,
      unreadCount,
    };

    emitToParticipants(
      req,
      conversation,
      "conversation:read",
      payload
    );

    return res.json({
      success: true,
      ...payload,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

/* =========================================
   EXPORT CONTROLLER
========================================= */

module.exports = {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
  markDelivered,
  markRead,
};
