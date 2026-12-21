const express = require("express");
const auth = require("../controllers/auth/auth-controller");
const { requireAuth } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rate-limit");

const router = express.Router();

router.post("/register", authLimiter, auth.registerUser);
router.post("/login", authLimiter, auth.loginUser);
router.post("/logout", auth.logoutUser);
router.get("/check-auth", requireAuth, auth.checkAuth);

module.exports = router;
