const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const OTP = require("../models/OTP");

const sendOTP = async (user) => {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.OTP_MODE !== "console"
  ) {
    throw new Error("OTP delivery provider is not configured");
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, 10);

  await OTP.findOneAndUpdate(
    { userId: user._id },
    {
      otpHash,
      attempts: 0,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  );

  console.log("----------------------------------------");
  console.log("SKILLLINK DEVELOPMENT OTP");
  console.log("Email:", user.email);
  console.log("Role:", user.role);
  console.log("OTP:", otp);
  console.log("Expires in 5 minutes");
  console.log("----------------------------------------");
};

module.exports = sendOTP;
