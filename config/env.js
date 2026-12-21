require("dotenv").config();

const isProduction = process.env.NODE_ENV === "production";

function list(value, fallback = []) {
  if (!value) return fallback;
  return value
    .split(",")
    .map((item) => item.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

const env = {
  isProduction,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  mongoPoolSize: Number(process.env.MONGO_POOL_SIZE) || 20,

  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",

  // Comma separated list, e.g. "https://shop.com,http://localhost:5173"
  clientOrigins: list(process.env.CLIENT_URL, ["http://localhost:5173"]),

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  adminSeed: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    userName: process.env.ADMIN_USERNAME || "admin",
  },

  keepAliveUrl: process.env.RENDER_EXTERNAL_URL,
};

// Public storefront address used in the sitemap, robots.txt and share previews.
// SITE_URL wins; otherwise the first non-localhost CLIENT_URL entry.
env.siteUrl = (
  process.env.SITE_URL ||
  env.clientOrigins.find((origin) => !/localhost|127\.0\.0\.1/.test(origin)) ||
  env.clientOrigins[0]
).replace(/\/$/, "");

const missing = [];
if (!env.mongoUri) missing.push("MONGODB_URI");
if (!env.jwtSecret) missing.push("JWT_SECRET");

if (missing.length) {
  // Fail fast: running without these would either crash later or be insecure.
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}

if (env.jwtSecret.length < 32) {
  console.warn("JWT_SECRET is shorter than 32 characters; use a long random value.");
}

module.exports = env;
