const Review = require("../models/Review");
const User = require("../models/User");
exports.list = async (req, res) => {
  try {
    const users = await User.find({ role: "professional", suspended: {$ne:true}, profession: { $exists: true, $nin: ["", null] } })
      .select("name profession experience experienceBand about skills availability city district state profilePhoto rating totalReviews isVerified")
      .sort({ name: 1 }).lean();
    const stats = await Review.aggregate([{ $match: { professional: { $in: users.map(u => u._id) } } }, { $group: { _id: "$professional", rating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } }]);
    const byId = new Map(stats.map(s => [String(s._id), s]));
    res.set("Cache-Control", "no-store");
    res.json({ success: true, professionals: users.map(u => ({
      id: String(u._id), name: u.name, profession: u.profession,
      experience: u.experience ?? 0, experienceBand: u.experienceBand || "",
      about: u.about || "", skills: u.skills || [], availability: u.availability || "available",
      location: [u.city, u.district, u.state].filter(Boolean).join(", "),
      profilePhoto: u.profilePhoto || "", rating: Math.round((byId.get(String(u._id))?.rating || 0) * 100) / 100,
      totalReviews: byId.get(String(u._id))?.totalReviews || 0, isVerified: u.isVerified === true
    })) });
  } catch (error) { console.error(error.message); res.status(500).json({success:false,message:"Unable to load professionals"}); }
};
