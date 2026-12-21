const mongoose = require("mongoose");

const AnalyticsPageViewSchema = new mongoose.Schema(
  {
    pageViewId: { type: String, required: true, unique: true },
    sessionId: { type: String, required: true, index: true },
    visitorId: { type: String, required: true },
    path: { type: String, required: true },
    title: { type: String, default: "" },
    durationMs: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: "analytics_pageviews" },
);

AnalyticsPageViewSchema.index({ startedAt: -1, path: 1 });

module.exports = mongoose.model("AnalyticsPageView", AnalyticsPageViewSchema);
