const mongoose = require("mongoose");

const AnalyticsSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true },
    visitorId: { type: String, required: true, index: true },
    userId: { type: String, default: null },
    landingPath: { type: String, default: "" },
    exitPath: { type: String, default: "" },
    pageCount: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
    referrer: { type: String, default: "" },
    country: { type: String, default: "" },
    countryCode: { type: String, default: "" },
    region: { type: String, default: "" },
    city: { type: String, default: "" },
    device: { type: String, default: "desktop" },
    browser: { type: String, default: "Other" },
    startedAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true, collection: "analytics_sessions" },
);

AnalyticsSessionSchema.index({ startedAt: -1 });

module.exports = mongoose.model("AnalyticsSession", AnalyticsSessionSchema);
