const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const env = require("./config/env");
const routes = require("./routes");
const { apiLimiter } = require("./middleware/rate-limit");
const { notFoundHandler, errorHandler } = require("./middleware/error-handler");

const app = express();

// Render / Vercel sit behind one proxy hop; this makes req.ip the real client IP.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server calls (no Origin) and the configured storefronts only.
      if (!origin || env.clientOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cache-Control", "Expires", "Pragma", "Accept-Language"],
    credentials: true,
    maxAge: 86400,
  }),
);

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api", apiLimiter, routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
