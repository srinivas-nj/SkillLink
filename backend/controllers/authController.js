const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ALLOWED PROFESSIONS

const allowedProfessions = [
  "Electrician",
  "Plumber",
  "Carpenter",
  "Painter",
  "Mechanic",
  "AC Technician",
  "Cleaning Professional",
  "Mason",
  "Gardener",
  "Appliance Repair"
];

// EMAIL NORMALIZATION

const normalizeEmail = (value) =>
  typeof value === "string"
    ? value.trim().toLowerCase()
    : "";

// COOKIE CONFIGURATION

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/"
});

// ERROR RESPONSE

const fail = (res, status, message) =>
  res.status(status).json({
    success: false,
    message
  });

// ALLOWED PROFILE FIELDS

const common = [
  "name",
  "phone",
  "about",
  "location",
  "address",
  "city",
  "district",
  "state",
  "pincode",
  "profilePhoto",
  "cover"
];

const customer = [
  "gender",
  "dob",
  "categories",
  "addresses",
  "notifications"
];

const professional = [
  "profession",
  "experienceBand",
  "skills",
  "availability",
  "work",
  "certificates",
  "gallery"
];

// SAFE USER RESPONSE

function formatUser(user) {
  const result = {
    id: user._id,
    email: user.email,
    role: user.role,
    isVerified: user.isVerified,

    experience: user.experience ?? 0,
    rating: user.rating ?? 0,
    totalReviews: user.totalReviews ?? 0,
    completedJobs: user.completedJobs ?? 0,
    totalEarnings: user.totalEarnings ?? 0,

    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };

  for (const key of [
    ...common,
    ...customer,
    ...professional
  ]) {
    result[key] = user[key];
  }

  return result;
}

// CREATE JWT SESSION

function createSession(res, user, status = 200) {
  const token = jwt.sign(
    {
      id: String(user._id),
      role: user.role,
      sessionVersion: user.sessionVersion || 0
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "1d",
      algorithm: "HS256"
    }
  );

  res.cookie("skilllink_token", token, {
    ...cookieOptions(),
    maxAge: 86400000
  });

  return res.status(status).json({
    success: true,
    message: "Authentication successful",
    user: formatUser(user),
    redirect: `/${user.role}/dashboard`
  });
}

// REGISTER USER

exports.register = async (req, res) => {
  try {
    const {
      name,
      phone,
      password,
      role,
      profession
    } = req.body;

    const email = normalizeEmail(req.body.email);

    // VALIDATE NAME

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 120
    ) {
      return fail(res, 400, "Enter a valid name");
    }

    // VALIDATE EMAIL

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail(res, 400, "Enter a valid email");
    }

    // VALIDATE MOBILE NUMBER

    if (
      typeof phone !== "string" ||
      !/^[6-9]\d{9}$/.test(phone)
    ) {
      return fail(
        res,
        400,
        "Enter a valid mobile number"
      );
    }

    // VALIDATE PASSWORD

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72
    ) {
      return fail(res, 400, "Invalid password length");
    }

    // VALIDATE ROLE

    if (!["customer", "professional"].includes(role)) {
      return fail(res, 400, "Invalid role");
    }

    // VALIDATE PROFESSION

    if (
      role === "professional" &&
      !allowedProfessions.includes(profession)
    ) {
      return fail(res, 400, "Select a valid profession");
    }

    // CHECK EXISTING ACCOUNT

    if (await User.findOne({ email })) {
      return fail(res, 409, "Account already exists");
    }

    // HASH PASSWORD

    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    // CREATE USER

    const user = await User.create({
      name: name.trim(),
      email,
      phone,
      password: hashedPassword,
      role,

      profession:
        role === "professional"
          ? profession
          : "",

      isVerified: false
    });

    // AUTOMATIC LOGIN

    return createSession(res, user, 201);

  } catch (error) {
    console.error("Registration error:", error.message);

    return fail(
      res,
      error.code === 11000 ? 409 : 500,
      error.code === 11000
        ? "Account already exists"
        : "Registration failed"
    );
  }
};

// LOGIN USER

exports.login = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const { password } = req.body;

    if (
      !email ||
      typeof password !== "string" ||
      Buffer.byteLength(password) > 72
    ) {
      return fail(
        res,
        400,
        "Email and valid password are required"
      );
    }

    const user = await User.findOne({ email })
      .select("+password");

    if (
      !user ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return fail(
        res,
        401,
        "Invalid email or password"
      );
    }

    if (user.suspended) return fail(res, 403, "Account suspended. Contact support.");
    return createSession(res, user);

  } catch (error) {
    console.error("Login error:", error.message);

    return fail(res, 500, "Login failed");
  }
};

// LOGOUT USER

exports.logout = async (req, res) => {
  const origin = req.get("origin");
  if (origin && origin !== (process.env.CLIENT_URL || "http://localhost:5173")) {
    return fail(res, 403, "Origin not allowed");
  }
  const token = req.cookies?.skilllink_token;
  let decoded;
  if (token) {
    try { decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }); }
    catch { /* Expired or invalid cookies can still be cleared. */ }
  }
  if (decoded) {
    try {
      const version = decoded.sessionVersion ?? 0;
      const filter = { _id: decoded.id, ...(version === 0 ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] } : { sessionVersion: version }) };
      const result = await User.updateOne(filter, { $inc: { sessionVersion: 1 } });
      if (result.modifiedCount) req.app.get("io")?.in(`user:${decoded.id}`).disconnectSockets(true);
    } catch (error) {
      console.error("Logout revocation failed:", error.message);
      return fail(res, 503, "Unable to revoke session. Please retry.");
    }
  }
  res.clearCookie("skilllink_token", cookieOptions());
  return res.json({ success: true, message: "Logged out successfully" });
};

// GET CURRENT USER

exports.getMe = (req, res) => {
  return res.json({
    success: true,
    user: formatUser(req.user)
  });
};

// EXPERIENCE OPTIONS

const bands = [
  "Fresher",
  "Less than 1 year",
  "1–3 years",
  "3–5 years",
  "5–10 years",
  "10+ years"
];

// IMAGE VALIDATION

const imageOK = (value) =>
  typeof value === "string" &&
  value.length <= 700000 &&
  (
    !value ||
    /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/
      .test(value)
  );

// UPDATE USER PROFILE

exports.updateProfile = async (req, res) => {
  try {
    const body = req.body;

    const allowed = [
      ...common,
      ...(
        req.user.role === "professional"
          ? professional
          : customer
      )
    ];

    const patch = {};

    // VALIDATE EVERY REQUESTED FIELD

    for (const [key, value] of Object.entries(body)) {

      // BLOCK PROTECTED FIELDS

      if (!allowed.includes(key)) {
        return fail(
          res,
          400,
          `Field cannot be edited: ${key}`
        );
      }

      // PROFILE AND COVER PHOTOS

      if (["profilePhoto", "cover"].includes(key)) {
        if (!imageOK(value)) {
          return fail(res, 400, "Invalid image");
        }
      }

      // PORTFOLIO GALLERY

      else if (key === "gallery") {
        if (
          !Array.isArray(value) ||
          value.length > 6 ||
          !value.every(imageOK)
        ) {
          return fail(res, 400, "Invalid gallery");
        }
      }

      // SKILLS AND SERVICE PREFERENCES

      else if (["skills", "categories"].includes(key)) {
        if (
          !Array.isArray(value) ||
          value.length > 50 ||
          !value.every(
            (item) =>
              typeof item === "string" &&
              item.length <= 120
          )
        ) {
          return fail(res, 400, "Invalid list");
        }
      }

      // ADDRESSES, EXPERIENCE AND CERTIFICATIONS

      else if (
        ["addresses", "work", "certificates"].includes(key)
      ) {
        const fields =
          key === "addresses"
            ? [
                "id",
                "type",
                "street",
                "city",
                "state",
                "pincode"
              ]
            : key === "work"
            ? [
                "title",
                "company",
                "duration",
                "description"
              ]
            : [
                "certificate",
                "organization",
                "year"
              ];

        if (
          !Array.isArray(value) ||
          value.length > 30 ||
          !value.every(
            (item) =>
              item &&
              typeof item === "object" &&
              !Array.isArray(item) &&
              Object.entries(item).every(
                ([field, fieldValue]) =>
                  fields.includes(field) &&
                  (
                    field === "id"
                      ? Number.isSafeInteger(fieldValue)
                      : typeof fieldValue === "string" &&
                        fieldValue.length <= 1000
                  )
              )
          )
        ) {
          return fail(
            res,
            400,
            "Invalid profile entries"
          );
        }
      }

      // NOTIFICATION PREFERENCES

      else if (key === "notifications") {
        if (
          !value ||
          typeof value !== "object" ||
          Array.isArray(value) ||
          !Object.entries(value).every(
            ([field, fieldValue]) =>
              [
                "bookings",
                "messages",
                "offers",
                "reminders"
              ].includes(field) &&
              typeof fieldValue === "boolean"
          )
        ) {
          return fail(
            res,
            400,
            "Invalid preferences"
          );
        }
      }

      // VALIDATE OTHER TEXT FIELDS

      else if (
        typeof value !== "string" ||
        value.length > 1000
      ) {
        return fail(
          res,
          400,
          "Invalid profile value"
        );
      }

      patch[key] = value;
    }

    // VALIDATE NAME

    if ("name" in patch && !patch.name.trim()) {
      return fail(res, 400, "Name is required");
    }

    // VALIDATE PHONE

    if (
      "phone" in patch &&
      !/^[6-9]\d{9}$/.test(patch.phone)
    ) {
      return fail(
        res,
        400,
        "Enter a valid mobile number"
      );
    }

    // VALIDATE PROFESSION

    if (
      "profession" in patch &&
      !allowedProfessions.includes(patch.profession)
    ) {
      return fail(
        res,
        400,
        "Select a valid profession"
      );
    }

    // VALIDATE EXPERIENCE

    if ("experienceBand" in patch) {
      if (!bands.includes(patch.experienceBand)) {
        return fail(res, 400, "Select experience");
      }

      patch.experience = [
        0, 0, 1, 3, 5, 10
      ][bands.indexOf(patch.experienceBand)];
    }

    // VALIDATE DATE OF BIRTH

    if (
      "dob" in patch &&
      patch.dob &&
      (
        !/^\d{4}-\d{2}-\d{2}$/.test(patch.dob) ||
        !Number.isFinite(Date.parse(patch.dob)) ||
        patch.dob >
          new Date().toISOString().slice(0, 10)
      )
    ) {
      return fail(res, 400, "Invalid date of birth");
    }

    // UPDATE CURRENT LOGGED-IN USER ONLY

    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: patch
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return fail(res, 404, "Account not found");
    }

    // RETURN UPDATED PROFILE

    return res.json({
      success: true,
      user: formatUser(user)
    });

  } catch (error) {
    console.error(
      "Profile update error:",
      error.message
    );

    return fail(
      res,
      error.name === "ValidationError" ||
      error.name === "CastError"
        ? 400
        : 500,
      "Unable to save profile"
    );
  }
};