const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const connectDB = require("./config/db");

dotenv.config({ path: path.join(__dirname, ".env") });
if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.CLIENT_URL = new URL(process.env.RENDER_EXTERNAL_URL).origin;
}

const {
  initializeSocket,
} = require("./socket/socketHandler");

const app = express();
const production = process.env.NODE_ENV === "production";
if (process.env.RENDER === "true") app.set("trust proxy", 1);

/* =========================================
   SERVER CONFIGURATION
========================================= */

const PORT = process.env.PORT || 5000;

const CLIENT_URL =
  process.env.CLIENT_URL || "http://localhost:5173";

/* =========================================
   HTTP SERVER AND SOCKET.IO
========================================= */

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
    credentials: true,
  },

  allowRequest: (req, callback) => {
    const origin = req.headers.origin;

    callback(
      null,
      !origin || origin === CLIENT_URL
    );
  },

  pingTimeout: 20000,
  pingInterval: 25000,

  maxHttpBufferSize: 100000,
});

/* Make Socket.IO available to controllers. */

app.set("io", io);

/* Initialize authenticated socket connections. */

initializeSocket(io);

/* =========================================
   SECURITY MIDDLEWARE
========================================= */

app.use(helmet(production ? {
  contentSecurityPolicy: { directives: {
    scriptSrc: ["'self'", "https://checkout.razorpay.com"],
    styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
    fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
    imgSrc: ["'self'", "data:", "blob:", "https://images.unsplash.com", "https://*.razorpay.com"],
    connectSrc: ["'self'", CLIENT_URL.replace(/^http/, "ws"), "https://*.razorpay.com"],
    frameSrc: ["https://*.razorpay.com"],
  } },
  crossOriginEmbedderPolicy: false,
} : {}));

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.use(cookieParser());

/* =========================================
   REQUEST BODY CONFIGURATION
========================================= */

app.use(
  "/api/auth/profile",
  express.json({ limit: "8mb" })
);

app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

/* =========================================
   AUTHENTICATION ROUTES
========================================= */

app.use(
  "/api/auth",
  require("./routes/authRoutes")
);

/* =========================================
   PROFESSIONAL DISCOVERY ROUTES
========================================= */

app.use(
  "/api/professionals",
  require("./routes/professionalRoutes")
);

/* =========================================
   BOOKING AND QUOTATION ROUTES
========================================= */

app.use(
  "/api/bookings",
  require("./routes/bookingRoutes")
);

/* =========================================
   MESSAGING ROUTES
========================================= */

app.use(
  "/api/messages",
  require("./routes/messageRoutes")
);

/* =========================================
   WELCOME ENDPOINT
========================================= */

app.use("/api/requests", require("./routes/requestRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));

if (!production) app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to SkillLink Backend API",
    developedBy: "Team TheCore",
  });
});

/* =========================================
   BACKEND HEALTH CHECK
========================================= */

app.get("/api/health", (req, res) => {
  const connected =
    mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    success: connected,
    message: "SkillLink backend is running",
    database: connected
      ? "Connected"
      : "Disconnected",
    timestamp: new Date().toISOString(),
  });
});

/* =========================================
   ROUTE NOT FOUND
========================================= */

/* SkillLink Phase 8A */
app.use('/api/payments', require('./routes/paymentRoutes'));

/* SkillLink Phase 9A */
app.use('/api/reviews', require('./routes/reviewRoutes'));

app.use("/api/ai", require("./routes/aiRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

if (production) {
  const dist = path.resolve(__dirname, "../frontend/dist");
  app.use(express.static(dist, { index: false }));
  app.get(/^(?!\/api(?:\/|$)|\/socket\.io(?:\/|$)).*/, (req, res, next) => {
    if (!req.accepts("html") || path.extname(req.path)) return next();
    res.set("Cache-Control", "no-cache");
    res.sendFile(path.join(dist, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

/* =========================================
   GLOBAL ERROR HANDLER
========================================= */

app.use((err, req, res, next) => {
  console.error(err.message);

  if (res.headersSent) {
    return next(err);
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message:
        "Upload size exceeded. Please reduce image size.",
    });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
});

/* =========================================
   SERVER ERROR HANDLING
========================================= */

server.on("error", (error) => {
  console.error(
    "Server startup failed:",
    error.message
  );

  process.exit(1);
});

/* =========================================
   START BACKEND SERVER
========================================= */

const startServer = async () => {
  try {
    await connectDB();

    // Ensure messaging indexes exist before accepting requests.
    await Promise.all([
      require("./models/Conversation").init(),
      require("./models/Message").init(),
      require("./models/ServiceRequest").init(),
      require("./models/Notification").init(),
    ]);

    server.listen(PORT, () => {
      console.log("----------------------------------------");
      console.log("SkillLink Backend Server Started");
      console.log(`Server: http://localhost:${PORT}`);
      console.log("MongoDB: Connected");
      console.log("Socket.IO: Initialized");
      console.log("Messaging API: Enabled");
      console.log("Developed by Team TheCore");
      console.log("----------------------------------------");
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
