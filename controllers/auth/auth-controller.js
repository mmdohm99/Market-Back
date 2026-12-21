const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const env = require("../../config/env");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, unauthorized, conflict } = require("../../utils/http-error");
const { cleanString, isEmail } = require("../../utils/validators");
const { COOKIE_NAME } = require("../../middleware/auth");

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Front and back live on different domains in production (Vercel + Render),
// which requires SameSite=None + Secure for the cookie to be sent.
const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? "none" : "lax",
  path: "/",
};

const publicUser = (user) => ({
  id: String(user._id || user.id),
  email: user.email,
  role: user.role,
  userName: user.userName,
});

const registerUser = asyncHandler(async (req, res) => {
  const userName = cleanString(req.body?.userName, 30);
  const email = cleanString(req.body?.email, 150).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (userName.length < 3) throw badRequest("User name must be at least 3 characters");
  if (!isEmail(email)) throw badRequest("Enter a valid email address");
  if (password.length < 8) throw badRequest("Password must be at least 8 characters");

  if (await User.exists({ $or: [{ email }, { userName }] })) {
    throw conflict("An account with this email or user name already exists");
  }

  await User.create({ userName, email, password: await bcrypt.hash(password, 12) });
  res.status(201).json({ success: true, message: "Account created. You can sign in now." });
});

const loginUser = asyncHandler(async (req, res) => {
  const email = cleanString(req.body?.email, 150).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  const user = await User.findOne({ email }).select("+password").lean();
  // Same message for both cases so attackers can't discover registered emails.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw unauthorized("Invalid email or password");
  }

  const payload = publicUser(user);
  const token = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

  res
    .cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS })
    .json({ success: true, message: `Welcome back, ${user.userName}!`, user: payload });
});

const logoutUser = (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions).json({ success: true, message: "Signed out" });
};

const checkAuth = (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ success: true, user: publicUser(req.user) });
};

module.exports = { registerUser, loginUser, logoutUser, checkAuth };
