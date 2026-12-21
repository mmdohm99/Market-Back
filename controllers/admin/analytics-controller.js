const AnalyticsPageView = require("../../models/AnalyticsPageView");
const AnalyticsSession = require("../../models/AnalyticsSession");
const asyncHandler = require("../../utils/async-handler");
const cache = require("../../helpers/cache");

const DAY = 24 * 60 * 60 * 1000;

function getRangeStart(range) {
  if (range === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return start;
  }
  if (range === "30d") return new Date(Date.now() - 30 * DAY);
  if (range === "all") return new Date(0);
  return new Date(Date.now() - 7 * DAY);
}

function fillDailyTrend(from, rows) {
  if (from.getTime() <= 0) return rows;
  const map = new Map(rows.map((r) => [r.date, r]));
  const days = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  const end = new Date();
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    days.push(map.get(key) || { date: key, sessions: 0, visitors: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

const toHostname = (referrer) => {
  if (!referrer) return "Direct";
  try {
    return new URL(referrer).hostname || referrer;
  } catch {
    return referrer;
  }
};

const countList = (rows) => rows.map((r) => ({ name: r._id || "Other", count: r.count }));

/**
 * All heavy lifting happens inside MongoDB with $facet aggregations,
 * so memory use stays flat no matter how many visits are stored.
 */
async function buildSummary(range) {
  const from = getRangeStart(range);
  const match = { startedAt: { $gte: from } };

  const [sessionFacet, pageFacet, liveVisitors, recentPageViews] = await Promise.all([
    AnalyticsSession.aggregate([
      { $match: match },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                sessions: { $sum: 1 },
                guestSessions: { $sum: { $cond: [{ $ifNull: ["$userId", false] }, 0, 1] } },
                bounced: { $sum: { $cond: [{ $lte: ["$pageCount", 1] }, 1, 0] } },
                duration: { $sum: "$durationMs" },
              },
            },
          ],
          visitors: [{ $group: { _id: "$visitorId" } }, { $count: "count" }],
          trend: [
            {
              $group: {
                _id: { day: { $dateToString: { format: "%Y-%m-%d", date: "$startedAt" } }, visitor: "$visitorId" },
                sessions: { $sum: 1 },
              },
            },
            { $group: { _id: "$_id.day", sessions: { $sum: "$sessions" }, visitors: { $sum: 1 } } },
            { $sort: { _id: 1 } },
            { $project: { _id: 0, date: "$_id", sessions: 1, visitors: 1 } },
          ],
          locations: [
            {
              $group: {
                _id: { country: "$country", city: "$city", visitor: "$visitorId" },
                region: { $first: "$region" },
                countryCode: { $first: "$countryCode" },
                sessions: { $sum: 1 },
              },
            },
            {
              $group: {
                _id: { country: "$_id.country", city: "$_id.city" },
                region: { $first: "$region" },
                countryCode: { $first: "$countryCode" },
                sessions: { $sum: "$sessions" },
                visitors: { $sum: 1 },
              },
            },
            { $sort: { sessions: -1 } },
            { $limit: 20 },
          ],
          devices: [{ $group: { _id: "$device", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          browsers: [{ $group: { _id: "$browser", count: { $sum: 1 } } }, { $sort: { count: -1 } }],
          referrers: [
            { $group: { _id: "$referrer", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 50 },
          ],
        },
      },
    ]).allowDiskUse(true),
    AnalyticsPageView.aggregate([
      { $match: match },
      {
        $facet: {
          total: [{ $count: "count" }],
          topPages: [
            {
              $group: {
                _id: { path: "$path", visitor: "$visitorId" },
                views: { $sum: 1 },
                duration: { $sum: "$durationMs" },
              },
            },
            {
              $group: {
                _id: "$_id.path",
                views: { $sum: "$views" },
                duration: { $sum: "$duration" },
                uniqueVisitors: { $sum: 1 },
              },
            },
            { $sort: { views: -1 } },
            { $limit: 20 },
          ],
        },
      },
    ]).allowDiskUse(true),
    AnalyticsSession.countDocuments({ lastSeenAt: { $gte: new Date(Date.now() - 5 * 60 * 1000) } }),
    AnalyticsPageView.find(match, "path title durationMs startedAt visitorId sessionId")
      .sort({ startedAt: -1 })
      .limit(40)
      .lean(),
  ]);

  const s = sessionFacet[0] || {};
  const p = pageFacet[0] || {};
  const totals = s.totals?.[0] || { sessions: 0, guestSessions: 0, bounced: 0, duration: 0 };

  // Merge referrers that share a hostname.
  const referrerMap = new Map();
  for (const row of s.referrers || []) {
    const host = toHostname(row._id);
    referrerMap.set(host, (referrerMap.get(host) || 0) + row.count);
  }

  const sessionIds = [...new Set(recentPageViews.map((v) => v.sessionId))];
  const recentSessions = await AnalyticsSession.find(
    { sessionId: { $in: sessionIds } },
    "sessionId userId country city device browser",
  ).lean();
  const sessionById = new Map(recentSessions.map((item) => [item.sessionId, item]));

  return {
    range,
    liveVisitors,
    totals: {
      visitors: s.visitors?.[0]?.count || 0,
      sessions: totals.sessions,
      guestSessions: totals.guestSessions,
      loggedInSessions: totals.sessions - totals.guestSessions,
      pageViews: p.total?.[0]?.count || 0,
      avgSessionDurationMs: totals.sessions ? Math.round(totals.duration / totals.sessions) : 0,
      bounceRate: totals.sessions ? Math.round((totals.bounced / totals.sessions) * 1000) / 10 : 0,
    },
    dailyTrend: fillDailyTrend(from, s.trend || []),
    topPages: (p.topPages || []).map((row) => ({
      path: row._id,
      views: row.views,
      uniqueVisitors: row.uniqueVisitors,
      avgDurationMs: row.views ? Math.round(row.duration / row.views) : 0,
    })),
    locations: (s.locations || []).map((row) => ({
      country: row._id.country || "Unknown",
      city: row._id.city || "Unknown",
      region: row.region || "",
      countryCode: row.countryCode || "",
      sessions: row.sessions,
      visitors: row.visitors,
    })),
    devices: countList(s.devices || []),
    browsers: countList(s.browsers || []),
    referrers: [...referrerMap]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    recentVisits: recentPageViews.map((view) => {
      const session = sessionById.get(view.sessionId);
      return {
        path: view.path,
        title: view.title,
        durationMs: view.durationMs,
        startedAt: view.startedAt,
        visitorId: view.visitorId,
        isGuest: !session?.userId,
        country: session?.country || "",
        city: session?.city || "",
        device: session?.device || "",
        browser: session?.browser || "",
      };
    }),
  };
}

const getAnalyticsSummary = asyncHandler(async (req, res) => {
  const range = ["today", "7d", "30d", "all"].includes(req.query.range) ? req.query.range : "7d";
  const data = await cache.remember(`analytics:${range}`, 30 * 1000, () => buildSummary(range));
  res.json({ success: true, data });
});

module.exports = { getAnalyticsSummary };
