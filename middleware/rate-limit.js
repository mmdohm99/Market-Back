const rateLimit = require("express-rate-limit");

const { translate, preferredLanguage } = require("../helpers/i18n");

// Rate-limit replies bypass the error handler, so translate here too.
const message = (text) => (req) => ({ success: false, message: translate(text, preferredLanguage(req)) });

// General API ceiling per IP. Generous so real shoppers never hit it.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 300,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests. Please slow down."),
});

// Brute-force protection for login / register.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many attempts. Try again in 15 minutes."),
});

// Order placement and coupon checks.
const checkoutLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many checkout attempts. Try again shortly."),
});

// Analytics beacons: one per page view plus a heartbeat.
const trackLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many tracking events."),
});

module.exports = { apiLimiter, authLimiter, checkoutLimiter, trackLimiter };
