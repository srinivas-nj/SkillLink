import { useSession } from "./SessionContext";
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

/* =========================================
   BOOKING API CONFIGURATION
========================================= */

const API_URL = `${
  (
    (import.meta.env.VITE_API_URL || (import.meta.env.PROD ? window.location.origin : "http://localhost:5000"))
  ).replace(/\/+$/, "")
}/api/bookings`;

/* =========================================
   API REQUEST
========================================= */

async function bookingRequest(
  path = "",
  method = "GET",
  body
) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    cache: "no-store",

    headers: {
      "Content-Type": "application/json",
    },

    ...(body !== undefined
      ? { body: JSON.stringify(body) }
      : {}),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    throw new Error(
      data?.message || "Booking request failed."
    );
  }

  return data;
}

/* =========================================
   GET ALL BOOKINGS
========================================= */

export async function getBookings() {
  const data = await bookingRequest();

  return Array.isArray(data.bookings)
    ? data.bookings
    : [];
}

/* =========================================
   CREATE BOOKING
========================================= */

export async function createBooking(details) {
  const data = await bookingRequest(
    "",
    "POST",
    details
  );

  return data.booking;
}

/* =========================================
   UPDATE BOOKING STATUS
========================================= */

export async function updateBookingStatus(id, status) {
  const data = await bookingRequest(
    `/${encodeURIComponent(id)}/status`,
    "PATCH",
    { status }
  );

  return data.booking;
}

/* =========================================
   SUBMIT QUOTATION — PROFESSIONAL
========================================= */

export async function submitQuotation(
  id,
  quotedPrice,
  quotationNote = ""
) {
  const amount = Number(quotedPrice);

  if (
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > 10000000
  ) {
    throw new Error(
      "Enter a valid quotation between ₹1 and ₹1 crore in whole rupees."
    );
  }

  if (
    typeof quotationNote !== "string" ||
    quotationNote.length > 2000
  ) {
    throw new Error(
      "Quotation description must not exceed 2000 characters."
    );
  }

  const data = await bookingRequest(
    `/${encodeURIComponent(id)}/quote`,
    "PATCH",
    {
      quotedPrice: amount,
      quotationNote: quotationNote.trim(),
    }
  );

  return data.booking;
}

/* =========================================
   RESPOND TO QUOTATION — CUSTOMER
========================================= */

export async function respondToQuotation(
  id,
  decision
) {
  if (!["approve", "reject"].includes(decision)) {
    throw new Error(
      "Invalid quotation decision."
    );
  }

  const data = await bookingRequest(
    `/${encodeURIComponent(id)}/quote/respond`,
    "PATCH",
    { decision }
  );

  return data.booking;
}

/* =========================================
   FORMAT BOOKING PRICE
========================================= */

export function formatBookingPrice(amount) {
  if (
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount < 1
  ) {
    return "Quote required";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/* =========================================
   BOOKING STATUS COLORS
========================================= */

export function getBookingStatusColor(status) {
  switch (status) {
    case "Pending":
      return {
        backgroundColor: "#fef3c7",
        color: "#92400e",
      };

    case "Quoted":
      return {
        backgroundColor: "#dbeafe",
        color: "#1d4ed8",
      };

    case "Accepted":
      return {
        backgroundColor: "#dcfce7",
        color: "#166534",
      };

    case "Completed":
      return {
        backgroundColor: "#d1fae5",
        color: "#065f46",
      };

    case "Rejected":
    case "Cancelled":
      return {
        backgroundColor: "#fee2e2",
        color: "#b91c1c",
      };

    default:
      return {
        backgroundColor: "#f1f5f9",
        color: "#475569",
      };
  }
}

/* =========================================
   REACT BOOKINGS HOOK
========================================= */

export function useBookings() {
  const { cache } = useSession();
  const [records, setBookings] = useState(() => cache.get("bookings") || []);
  const bookings = [...records].sort((a,b)=>Date.parse(b.updatedAt||b.createdAt||0)-Date.parse(a.updatedAt||a.createdAt||0));
  const [loading, setLoading] = useState(() => !cache.has("bookings"));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const mounted = useRef(false);
  const requestVersion = useRef(0);
  const mutationLock = useRef(false);

  /* =========================================
     REFRESH BOOKINGS
  ========================================= */

  const refreshBookings = useCallback(async () => {
    if (mutationLock.current) return;

    const version = ++requestVersion.current;

    try {
      const records = await getBookings();

      if (
        mounted.current &&
        version === requestVersion.current
      ) {
        cache.set("bookings", records);
        setBookings(records);
        setError("");
      }
    } catch (err) {
      if (
        mounted.current &&
        version === requestVersion.current
      ) {
        setError(
          err.message || "Unable to load bookings."
        );
      }
    } finally {
      if (
        mounted.current &&
        version === requestVersion.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  /* =========================================
     AUTOMATIC SYNCHRONIZATION
  ========================================= */

  useEffect(() => {
    mounted.current = true;

    refreshBookings();

    const interval = setInterval(() => {
      refreshBookings();
    }, 10000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshBookings();
      }
    };

    window.addEventListener(
      "focus",
      refreshBookings
    );

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      mounted.current = false;
      requestVersion.current++;

      clearInterval(interval);

      window.removeEventListener(
        "focus",
        refreshBookings
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [refreshBookings]);

  /* =========================================
     SHARED BOOKING MUTATION HANDLER
  ========================================= */

  const runMutation = useCallback(
    async (operation, prepend = false) => {
      if (mutationLock.current) {
        throw new Error(
          "Please wait for the current booking operation."
        );
      }

      cache.delete("bookings");
      mutationLock.current = true;
      requestVersion.current++;

      setBusy(true);
      setError("");

      try {
        const booking = await operation();

        if (!booking?.id) {
          throw new Error(
            "Invalid booking response from server."
          );
        }

        if (mounted.current) {
          setBookings((previous) => {
            if (prepend) {
              return [
                booking,
                ...previous.filter(
                  (item) => item.id !== booking.id
                ),
              ];
            }

            const exists = previous.some(
              (item) => item.id === booking.id
            );

            if (!exists) {
              return [booking, ...previous];
            }

            return previous.map((item) =>
              item.id === booking.id
                ? booking
                : item
            );
          });
        }

        return booking;
      } catch (err) {
        if (mounted.current) {
          setError(
            err.message ||
              "Unable to update booking."
          );
        }

        throw err;
      } finally {
        mutationLock.current = false;

        if (mounted.current) {
          setBusy(false);
          setLoading(false);
        }
      }
    },
    []
  );

  /* =========================================
     CREATE NEW BOOKING
  ========================================= */

  const addBooking = useCallback(
    async (details) => {
      return runMutation(
        () => createBooking(details),
        true
      );
    },
    [runMutation]
  );

  /* =========================================
     CHANGE BOOKING STATUS
  ========================================= */

  const changeStatus = useCallback(
    async (id, status) => {
      return runMutation(() =>
        updateBookingStatus(id, status)
      );
    },
    [runMutation]
  );

  /* =========================================
     SEND PRICE QUOTATION
  ========================================= */

  const sendQuotation = useCallback(
    async (
      id,
      quotedPrice,
      quotationNote = ""
    ) => {
      return runMutation(() =>
        submitQuotation(
          id,
          quotedPrice,
          quotationNote
        )
      );
    },
    [runMutation]
  );

  /* =========================================
     APPROVE OR REJECT QUOTATION
  ========================================= */

  const respondQuotation = useCallback(
    async (id, decision) => {
      return runMutation(() =>
        respondToQuotation(id, decision)
      );
    },
    [runMutation]
  );

  /* =========================================
     APPROVE QUOTATION
  ========================================= */

  const approveQuotation = useCallback(
    async (id) => {
      return respondQuotation(id, "approve");
    },
    [respondQuotation]
  );

  /* =========================================
     REJECT QUOTATION
  ========================================= */

  const rejectQuotation = useCallback(
    async (id) => {
      return respondQuotation(id, "reject");
    },
    [respondQuotation]
  );

  /* =========================================
     DERIVED BOOKING STATISTICS
  ========================================= */

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "Pending"
  );

  const quotedBookings = bookings.filter(
    (booking) => booking.status === "Quoted"
  );

  const acceptedBookings = bookings.filter(
    (booking) => booking.status === "Accepted"
  );

  const completedBookings = bookings.filter(
    (booking) => booking.status === "Completed"
  );

  const rejectedBookings = bookings.filter(
    (booking) => booking.status === "Rejected"
  );

  const cancelledBookings = bookings.filter(
    (booking) => booking.status === "Cancelled"
  );

  const activeBookings = bookings.filter(
    (booking) =>
      ["Pending", "Quoted", "Accepted"].includes(
        booking.status
      )
  );

  /* =========================================
     RETURN HOOK VALUES
  ========================================= */

  return {
    bookings,
    loading,
    error,
    busy,

    // Existing booking functions
    refreshBookings,
    addBooking,
    changeStatus,

    // New quotation functions
    sendQuotation,
    respondQuotation,
    approveQuotation,
    rejectQuotation,

    // Booking statistics
    pendingBookings,
    quotedBookings,
    acceptedBookings,
    completedBookings,
    rejectedBookings,
    cancelledBookings,
    activeBookings,
  };
}

export function bookingActivityTime(item) { const fmt=v=>v?new Date(v).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'Unavailable'; return `Created: ${fmt(item.createdAt)} · Updated: ${fmt(item.updatedAt)}`; }
export default useBookings;