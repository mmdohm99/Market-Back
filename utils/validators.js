const mongoose = require("mongoose");

const isObjectId = (value) =>
  typeof value === "string" && mongoose.Types.ObjectId.isValid(value);

// Escapes user input before it is used inside a RegExp (prevents ReDoS / injection).
const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const slugify = (value = "") =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-")
    .replace(/(^-|-$)/g, "");

const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const cleanString = (value, max = 500) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const isValidUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const isEmail = (value) =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

// Reads ?page=&limit= safely. limit is capped so one request can't dump the DB.
function parsePagination(query, { defaultLimit = 24, maxLimit = 100 } = {}) {
  const page = Math.max(1, Math.floor(toNumber(query.page, 1)));
  const limit = Math.min(
    maxLimit,
    Math.max(1, Math.floor(toNumber(query.limit, defaultLimit))),
  );
  return { page, limit, skip: (page - 1) * limit };
}

function paginationMeta({ page, limit }, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    hasMore: page * limit < total,
  };
}

// Keeps only the listed keys from a request body (prevents mass assignment).
function pick(source = {}, keys = []) {
  return keys.reduce((acc, key) => {
    if (source[key] !== undefined) acc[key] = source[key];
    return acc;
  }, {});
}

module.exports = {
  isObjectId,
  escapeRegex,
  slugify,
  toNumber,
  cleanString,
  isValidUrl,
  isEmail,
  parsePagination,
  paginationMeta,
  pick,
};
