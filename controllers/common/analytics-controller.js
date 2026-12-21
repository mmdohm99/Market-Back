const AnalyticsPageView = require("../../models/AnalyticsPageView");
const AnalyticsSession = require("../../models/AnalyticsSession");
const { resolveGeo } = require("../../helpers/geo");
const { cleanString } = require("../../utils/validators");

const SKIP_PATH_PREFIXES = ["/admin", "/auth", "/unauth-page"];
const MAX_DURATION_MS = 8 * 60 * 60 * 1000;
const ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

function parseDevice(userAgent = "") {
  const ua = userAgent || "";
  let device = "desktop";
  if (/iPad|Tablet|PlayBook/i.test(ua)) device = "tablet";
  else if (/Mobi|Android|iPhone|iPod/i.test(ua)) device = "mobile";

  let browser = "Other";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";

  return { device, browser };
}

const clampDuration = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), MAX_DURATION_MS) : 0;
};

// Geo lookup runs after the response is sent, once per new session.
function fillSessionGeo(req, sessionId) {
  resolveGeo(req)
    .then((geo) => {
      if (!geo.country) return;
      return AnalyticsSession.updateOne(
        { sessionId },
        { $set: { country: geo.country, countryCode: geo.countryCode, region: geo.region, city: geo.city } },
      );
    })
    .catch(() => {});
}

/**
 * Called on every page view and every 30 s heartbeat.
 * Hot path: two indexed upserts, no counts, no external calls.
 */
const trackVisit = async (req, res) => {
  try {
    const { visitorId, sessionId, pageViewId, path, title, referrer, durationMs, sessionDurationMs } =
      req.body || {};

    if (![visitorId, sessionId, pageViewId].every((id) => ID_PATTERN.test(String(id || "")))) {
      return res.status(400).json({ success: false, message: "Invalid tracking ids" });
    }

    const cleanPath = cleanString(path, 300);
    if (!cleanPath.startsWith("/") || SKIP_PATH_PREFIXES.some((p) => cleanPath.startsWith(p))) {
      return res.json({ success: true, skipped: true });
    }

    const now = new Date();
    const pageDuration = clampDuration(durationMs);
    const sessionDuration = Math.max(clampDuration(sessionDurationMs), pageDuration);

    const pageView = await AnalyticsPageView.findOneAndUpdate(
      { pageViewId },
      {
        $setOnInsert: {
          pageViewId,
          sessionId,
          visitorId,
          path: cleanPath,
          title: cleanString(title, 180),
          startedAt: now,
        },
        $max: { durationMs: pageDuration },
      },
      { upsert: true, includeResultMetadata: true, projection: { _id: 1 } },
    );
    const isNewPageView = !pageView.lastErrorObject?.updatedExisting;

    const { device, browser } = parseDevice(req.headers["user-agent"]);
    const session = await AnalyticsSession.findOneAndUpdate(
      { sessionId },
      {
        $setOnInsert: {
          sessionId,
          visitorId,
          landingPath: cleanPath,
          referrer: cleanString(referrer, 400),
          device,
          browser,
          startedAt: now,
        },
        $set: {
          exitPath: cleanPath,
          lastSeenAt: now,
          ...(req.user?.id ? { userId: req.user.id } : {}),
        },
        $inc: { pageCount: isNewPageView ? 1 : 0 },
        $max: { durationMs: sessionDuration },
      },
      { upsert: true, includeResultMetadata: true, projection: { _id: 1 } },
    );

    res.json({ success: true });

    if (!session.lastErrorObject?.updatedExisting) fillSessionGeo(req, sessionId);
  } catch (error) {
    console.error("trackVisit failed:", error.message);
    if (!res.headersSent) res.status(500).json({ success: false, message: "Error tracking visit" });
  }
};

module.exports = { trackVisit };
