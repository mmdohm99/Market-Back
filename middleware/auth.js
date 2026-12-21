const jwt = require("jsonwebtoken");
const env = require("../config/env");
const { unauthorized, forbidden } = require("../utils/http-error");

const COOKIE_NAME = "token";

function readUser(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    return jwt.verify(token, env.jwtSecret);
  } catch {
    return null;
  }
}

// Rejects the request unless a valid session cookie is present.
function requireAuth(req, res, next) {
  const user = readUser(req);
  if (!user) return next(unauthorized());
  req.user = user;
  next();
}

// Attaches req.user when signed in, but lets guests through (e.g. guest checkout).
function optionalAuth(req, res, next) {
  req.user = readUser(req);
  next();
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") return next(forbidden());
  next();
}

module.exports = { COOKIE_NAME, requireAuth, optionalAuth, requireAdmin };
