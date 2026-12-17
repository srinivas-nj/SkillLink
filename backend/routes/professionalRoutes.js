const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const { list } = require("../controllers/professionalController");
router.get("/", protect, list);
module.exports = router;
