import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { io } from "socket.io-client";

/* =========================================
   API CONFIGURATION
========================================= */

const API_URL = (
  (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? window.location.origin : "http://localhost:5000"))
).replace(/\/+$/, "");

const MESSAGES_URL = `${API_URL}/api/messages`;

async function messageRequest(
  path,
  method = "GET",
  body
) {
  const response = await fetch(
    `${MESSAGES_URL}${path}`,
    {
      method,
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
      ...(body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
    }
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(
      data.message || "Messaging request failed."
    );
  }

  return data;
}

/* =========================================
   API FUNCTIONS
========================================= */

export function getConversations() {
  return messageRequest("/conversations");
}

export function createConversation(participantId) {
  return messageRequest(
    "/conversations",
    "POST",
    { participantId }
  );
}

export function getMessages(
  conversationId,
  before = null
) {
  const params = new URLSearchParams({
    limit: "50",
  });

  if (before) {
    params.set("before", before);
  }

  return messageRequest(
    `/conversations/${conversationId}/messages?${params}`
  );
}

export function sendMessage(
  conversationId,
  text,
  clientMessageId = crypto.randomUUID()
) {
  return messageRequest(
    `/conversations/${conversationId}/messages`,
    "POST",
    {
      text,
      clientMessageId,
    }
  );
}

export function markMessageDelivered(messageId) {
  return messageRequest(
    `/messages/${messageId}/delivered`,
    "PATCH"
  );
}

export function markConversationRead(
  conversationId,
  throughMessageId
) {
  return messageRequest(
    `/conversations/${conversationId}/read`,
    "PATCH",
    { throughMessageId }
  );
}

/* =========================================
   MESSAGE HELPERS
========================================= */

const STATUS_ORDER = {
  sent: 0,
  delivered: 1,
  read: 2,
};

function compareMessages(a, b) {
  return (
    new Date(a.createdAt) -
      new Date(b.createdAt) ||
    String(a.id).localeCompare(String(b.id))
  );
}

function mergeMessages(previous, incoming) {
  const records = new Map(
    previous.map((message) => [
      message.id,
      message,
    ])
  );

  for (const message of incoming) {
    const existing = records.get(message.id);

    if (
      existing &&
      STATUS_ORDER[existing.status] >
        STATUS_ORDER[message.status]
    ) {
      records.set(message.id, {
        ...message,
        ...existing,
      });
    } else {
      records.set(message.id, {
        ...existing,
        ...message,
      });
    }
  }

  return [...records.values()].sort(
    compareMessages
  );
}

export function formatMessageTime(date) {
  if (!date) return "";

  return new Date(date).toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }
  );
}

export function formatMessageDate(date) {
  if (!date) return "";

  const value = new Date(date);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (
    value.toDateString() === today.toDateString()
  ) {
    return "Today";
  }

  if (
    value.toDateString() ===
    yesterday.toDateString()
  ) {
    return "Yesterday";
  }

  return value.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* =========================================
   MAIN MESSAGING HOOK
========================================= */

export function useMessages(userId) {
  const currentUserId = userId
    ? String(userId)
    : "";

  const [conversations, setConversations] =
    useState([]);

  const [messages, setMessages] =
    useState([]);

  const [activeConversationId, setActiveId] =
    useState(null);

  const [onlineUsers, setOnlineUsers] =
    useState({});

  const [typingUsers, setTypingUsers] =
    useState({});

  const [connected, setConnected] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [messagesLoading, setMessagesLoading] =
    useState(false);

  const [sending, setSending] =
    useState(false);

  const [error, setError] =
    useState("");

  const [hasMore, setHasMore] =
    useState(false);

  const [nextCursor, setNextCursor] =
    useState(null);

  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const messagesRef = useRef([]);
  const mountedRef = useRef(false);
  const historyVersion = useRef(0);
  const conversationVersion = useRef(0);
  const refreshTimer = useRef(null);
  const typingTimer = useRef(null);
  const typingLastSent = useRef(0);
  const sendingRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const deliveryPending = useRef(new Set());
  const readPending = useRef(new Set());

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  /* =========================================
     REFRESH CONVERSATIONS
  ========================================= */

  const refreshConversations = useCallback(
    async () => {
      if (!currentUserId) return [];

      const version =
        ++conversationVersion.current;

      try {
        const data = await getConversations();

        if (
          mountedRef.current &&
          version === conversationVersion.current
        ) {
          setConversations(data.conversations);
        }

        return data.conversations;
      } catch (err) {
        if (
          mountedRef.current &&
          version === conversationVersion.current
        ) {
          setError(err.message);
        }

        return [];
      }
    },
    [currentUserId]
  );

  const scheduleRefresh = useCallback(() => {
    clearTimeout(refreshTimer.current);

    refreshTimer.current = setTimeout(() => {
      refreshConversations();
    }, 250);
  }, [refreshConversations]);

  /* =========================================
     DELIVERY RECEIPTS
  ========================================= */

  const acknowledgeDelivery = useCallback(
    async (message) => {
      if (
        message.receiverId !== currentUserId ||
        message.status !== "sent" ||
        deliveryPending.current.has(message.id)
      ) {
        return;
      }

      deliveryPending.current.add(message.id);

      try {
        const data = await markMessageDelivered(
          message.id
        );

        if (
          mountedRef.current &&
          activeRef.current ===
            message.conversationId
        ) {
          setMessages((previous) =>
            mergeMessages(previous, [
              data.message,
            ])
          );
        }
      } catch {
        // Retry on the next history refresh.
      } finally {
        deliveryPending.current.delete(
          message.id
        );
      }
    },
    [currentUserId]
  );

  /* =========================================
     READ RECEIPTS
  ========================================= */

  const markRead = useCallback(
    async (conversationId, messageId) => {
      if (
        !conversationId ||
        !messageId ||
        document.visibilityState !== "visible" ||
        !document.hasFocus() ||
        activeRef.current !== conversationId
      ) {
        return;
      }

      const key =
        `${conversationId}:${messageId}`;

      if (readPending.current.has(key)) {
        return;
      }

      readPending.current.add(key);

      try {
        const receipt = await markConversationRead(conversationId, messageId);
        if (mountedRef.current && activeRef.current === conversationId) {
          const cursor = {id: receipt.throughMessageId, createdAt: receipt.throughCreatedAt};
          setMessages(previous => previous.map(message =>
            message.conversationId === conversationId && message.receiverId === currentUserId &&
            message.status !== "read" && compareMessages(message, cursor) <= 0
              ? {...message, status:"read", readAt:receipt.readAt, deliveredAt:message.deliveredAt || receipt.readAt} : message));
          setConversations(previous => previous.map(c => c.id === conversationId ? {...c, unreadCount:receipt.unreadCount} : c));
        }

        scheduleRefresh();
      } catch {
        // Retry when the conversation refreshes.
      } finally {
        readPending.current.delete(key);
      }
    },
    [scheduleRefresh, currentUserId]
  );

  /* =========================================
     LOAD MESSAGE HISTORY
  ========================================= */

  const loadHistory = useCallback(
    async (conversationId) => {
      if (!conversationId) return;

      const version = ++historyVersion.current;

      setMessagesLoading(true);

      try {
        const data = await getMessages(
          conversationId
        );

        if (
          !mountedRef.current ||
          activeRef.current !== conversationId ||
          version !== historyVersion.current
        ) {
          return;
        }

        setMessages((previous) =>
          mergeMessages(
            previous.filter(
              (message) =>
                message.conversationId ===
                conversationId
            ),
            data.messages
          )
        );

        setHasMore(data.hasMore);
        setNextCursor(data.nextCursor);

        for (const message of data.messages) {
          acknowledgeDelivery(message);
        }
      } catch (err) {
        if (
          mountedRef.current &&
          version === historyVersion.current
        ) {
          setError(err.message);
        }
      } finally {
        if (
          mountedRef.current &&
          version === historyVersion.current
        ) {
          setMessagesLoading(false);
        }
      }
    },
    [acknowledgeDelivery]
  );

  /* =========================================
     READ VISIBLE CONVERSATION
  ========================================= */

  useEffect(() => {
    function readVisibleMessages() {
      const conversationId = activeRef.current;

      const unread = messagesRef.current.filter(
        (message) =>
          message.conversationId ===
            conversationId &&
          message.receiverId === currentUserId &&
          message.status !== "read"
      );

      const latest = unread[unread.length - 1];

      if (latest) {
        markRead(conversationId, latest.id);
      }
    }

    readVisibleMessages();

    window.addEventListener(
      "focus",
      readVisibleMessages
    );

    document.addEventListener(
      "visibilitychange",
      readVisibleMessages
    );

    return () => {
      window.removeEventListener(
        "focus",
        readVisibleMessages
      );

      document.removeEventListener(
        "visibilitychange",
        readVisibleMessages
      );
    };
  }, [messages, currentUserId, markRead]);

  /* =========================================
     SOCKET.IO CONNECTION
  ========================================= */

  useEffect(() => {
    mountedRef.current = true;

    if (!currentUserId) {
      return () => {
        mountedRef.current = false;
      };
    }

    setLoading(true);
    setError("");

    refreshConversations().finally(() => {
      if (mountedRef.current) {
        setLoading(false);
      }
    });

    const socket = io(API_URL, {
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      setError("");

      refreshConversations();

      if (activeRef.current) {
        loadHistory(activeRef.current);

        socket.emit(
          "presence:get",
          {
            conversationId: activeRef.current,
          },
          (result) => {
            if (result?.success) {
              setOnlineUsers((previous) => ({
                ...previous,
                [result.userId]: result.online,
              }));
            }
          }
        );
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
      setOnlineUsers({});
      setTypingUsers({});
    });

    socket.on("connect_error", () => {
      setConnected(false);
    });

    socket.on("message:new", (message) => {
      if (
        activeRef.current ===
        message.conversationId
      ) {
        setMessages((previous) =>
          mergeMessages(previous, [message])
        );
      }

      acknowledgeDelivery(message);
      scheduleRefresh();
    });

    socket.on("message:status", (message) => {
      if (
        activeRef.current ===
        message.conversationId
      ) {
        setMessages((previous) =>
          mergeMessages(previous, [message])
        );
      }
    });

    socket.on("conversation:read", (payload) => {
      if (
        activeRef.current ===
        payload.conversationId
      ) {
        const cursor = {
          id: payload.throughMessageId,
          createdAt: payload.throughCreatedAt,
        };

        setMessages((previous) =>
          previous.map((message) => {
            if (
              message.receiverId ===
                payload.readerId &&
              compareMessages(message, cursor) <= 0 &&
              message.status !== "read"
            ) {
              return {
                ...message,
                status: "read",
                readAt: payload.readAt,
                deliveredAt:
                  message.deliveredAt ||
                  payload.readAt,
              };
            }

            return message;
          })
        );
      }

      scheduleRefresh();
    });

    socket.on("presence:update", (payload) => {
      setOnlineUsers((previous) => ({
        ...previous,
        [payload.userId]: payload.online,
      }));
    });

    socket.on("typing:update", (payload) => {
      setTypingUsers((previous) => ({
        ...previous,
        [payload.conversationId]:
          payload.typing,
      }));
    });

    socket.connect();

    /* REST fallback during socket interruption. */

    const poll = setInterval(() => {
      if (!socket.connected) {
        refreshConversations();

        if (activeRef.current) {
          loadHistory(activeRef.current);
        }
      }
    }, 10000);

    return () => {
      mountedRef.current = false;

      historyVersion.current += 1;
      conversationVersion.current += 1;

      clearInterval(poll);
      clearTimeout(refreshTimer.current);
      clearTimeout(typingTimer.current);

      socket.removeAllListeners();
      socket.disconnect();

      socketRef.current = null;
    };
  }, [
    currentUserId,
    refreshConversations,
    loadHistory,
    acknowledgeDelivery,
    scheduleRefresh,
  ]);

  /* =========================================
     TYPING INDICATORS
  ========================================= */

  const stopTyping = useCallback(() => {
    clearTimeout(typingTimer.current);

    typingLastSent.current = 0;

    if (
      socketRef.current?.connected &&
      activeRef.current
    ) {
      socketRef.current.emit("typing:set", {
        conversationId: activeRef.current,
        typing: false,
      });
    }
  }, []);

  const notifyTyping = useCallback(() => {
    if (
      !socketRef.current?.connected ||
      !activeRef.current
    ) {
      return;
    }

    const now = Date.now();

    if (
      now - typingLastSent.current >= 2000
    ) {
      typingLastSent.current = now;

      socketRef.current.emit("typing:set", {
        conversationId: activeRef.current,
        typing: true,
      });
    }

    clearTimeout(typingTimer.current);

    typingTimer.current = setTimeout(
      stopTyping,
      3000
    );
  }, [stopTyping]);

  /* =========================================
     SELECT CONVERSATION
  ========================================= */

  const selectConversation = useCallback(
    async (conversationId) => {
      stopTyping();

      historyVersion.current += 1;

      activeRef.current = conversationId || null;

      setActiveId(conversationId || null);
      setMessages([]);
      setHasMore(false);
      setNextCursor(null);
      setMessagesLoading(false);
      setError("");

      if (!conversationId) return;

      if (socketRef.current?.connected) {
        socketRef.current.emit(
          "presence:get",
          { conversationId },
          (result) => {
            if (result?.success) {
              setOnlineUsers((previous) => ({
                ...previous,
                [result.userId]: result.online,
              }));
            }
          }
        );
      }

      await loadHistory(conversationId);
    },
    [loadHistory, stopTyping]
  );

  /* =========================================
     START PRIVATE CONVERSATION
  ========================================= */

  const startConversation = useCallback(
    async (participantId) => {
      setError("");

      try {
        const data = await createConversation(
          participantId
        );

        await refreshConversations();

        await selectConversation(
          data.conversation.id
        );

        return data.conversation;
      } catch (err) {
        setError(err.message);
        return null;
      }
    },
    [
      refreshConversations,
      selectConversation,
    ]
  );

  /* =========================================
     SEND MESSAGE
  ========================================= */

  const send = useCallback(
    async (
      text,
      clientMessageId = crypto.randomUUID()
    ) => {
      const conversationId = activeRef.current;

      if (
        !conversationId ||
        sendingRef.current
      ) {
        return null;
      }

      if (
        typeof text !== "string" ||
        !text.trim() ||
        text.trim().length > 2000
      ) {
        setError(
          "Message must contain 1 to 2000 characters."
        );

        return null;
      }

      sendingRef.current = true;

      setSending(true);
      setError("");

      stopTyping();

      try {
        const data = await sendMessage(
          conversationId,
          text.trim(),
          clientMessageId
        );

        if (
          mountedRef.current &&
          activeRef.current === conversationId
        ) {
          setMessages((previous) =>
            mergeMessages(previous, [
              data.message,
            ])
          );
        }

        scheduleRefresh();

        return data.message;
      } catch (err) {
        if (mountedRef.current) {
          setError(err.message);
        }

        return null;
      } finally {
        sendingRef.current = false;

        if (mountedRef.current) {
          setSending(false);
        }
      }
    },
    [scheduleRefresh, stopTyping]
  );

  /* =========================================
     LOAD OLDER MESSAGES
  ========================================= */

  const loadMoreMessages = useCallback(
    async () => {
      const conversationId = activeRef.current;
      const version = historyVersion.current;

      if (
        !conversationId ||
        !hasMore ||
        !nextCursor ||
        messagesLoading ||
        loadingMoreRef.current
      ) {
        return;
      }

      loadingMoreRef.current = true;

      setMessagesLoading(true);

      try {
        const data = await getMessages(
          conversationId,
          nextCursor
        );

        if (
          !mountedRef.current ||
          activeRef.current !== conversationId ||
          version !== historyVersion.current
        ) {
          return;
        }

        setMessages((previous) =>
          mergeMessages(
            previous,
            data.messages
          )
        );

        setHasMore(data.hasMore);
        setNextCursor(data.nextCursor);

        for (const message of data.messages) {
          acknowledgeDelivery(message);
        }
      } catch (err) {
        if (
          mountedRef.current &&
          version === historyVersion.current
        ) {
          setError(err.message);
        }
      } finally {
        loadingMoreRef.current = false;

        if (
          mountedRef.current &&
          version === historyVersion.current
        ) {
          setMessagesLoading(false);
        }
      }
    },
    [
      hasMore,
      nextCursor,
      messagesLoading,
      acknowledgeDelivery,
    ]
  );

  /* =========================================
     DERIVED VALUES
  ========================================= */

  const activeConversation =
    conversations.find(
      (conversation) =>
        conversation.id === activeConversationId
    ) || null;

  const totalUnreadCount = conversations.reduce(
    (total, conversation) =>
      total + (conversation.unreadCount || 0),
    0
  );

  const participantOnline = Boolean(
    onlineUsers[
      activeConversation?.participant?.id
    ]
  );

  const participantTyping = Boolean(
    typingUsers[activeConversationId]
  );

  /* =========================================
     RETURN HOOK
  ========================================= */

  return {
    conversations,
    messages,
    activeConversation,
    activeConversationId,

    connected,
    loading,
    messagesLoading,
    sending,
    error,

    onlineUsers,
    typingUsers,
    participantOnline,
    participantTyping,
    totalUnreadCount,

    hasMore,

    refreshConversations,
    selectConversation,
    startConversation,
    send,
    loadMoreMessages,

    notifyTyping,
    stopTyping,

    clearError: () => setError(""),
  };
}

export default useMessages;
