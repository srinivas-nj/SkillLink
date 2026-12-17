const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
  register,
  login,
  logout,
  getMe,
  updateProfile,
} = require("../controllers/authController");

const {
  protect,
} = require("../middleware/authMiddleware");

const router = express.Router();

// AUTHENTICATION RATE LIMITER

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many attempts. Try again later.",
  },
});

// PROFILE UPDATE RATE LIMITER

const profileLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many profile updates. Try again later.",
  },
});

// AUTHENTICATION ROUTES

router.post("/register", authLimiter, register);

router.post("/login", authLimiter, login);

router.post("/logout", logout);

// GET LOGGED-IN USER

router.get("/me", protect, getMe);

// UPDATE USER PROFILE

router.post(
  "/profile",
  protect,
  profileLimiter,
  updateProfile
);

router.use("/professional-tools", require("./professionalToolsRoutes"));

module.exports = router;