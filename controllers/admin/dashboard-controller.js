const Order = require("../../models/Order");
const Product = require("../../models/Product");
const User = require("../../models/User");
const AnalyticsSession = require("../../models/AnalyticsSession");
const asyncHandler = require("../../utils/async-handler");
const cache = require("../../helpers/cache");
const { ORDER_STATUSES, CANCELLED_STATUSES, normalizeOrderStatus } = require("../../constants/order");

const DAY = 24 * 60 * 60 * 1000;
const RANGES = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };

function getPeriods(range) {
  const days = RANGES[range] || RANGES["30d"];
  const now = new Date();
  const from = new Date(now.getTime() - days * DAY);
  from.setHours(0, 0, 0, 0);
  const prevFrom = new Date(from.getTime() - days * DAY);
  return { days, now, from, prevFrom, bucket: days > 90 ? "month" : "day" };
}

const pctChange = (current, previous) => {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

const notCancelled = { $nin: [...CANCELLED_STATUSES, "Rejected"] };
const lineTotal = { $multiply: [{ $toDouble: { $ifNull: ["$cartItems.price", 0] } }, { $ifNull: ["$cartItems.quantity", 0] }] };

// Fills missing days/months with zeros so the chart has an unbroken axis.
function fillTrend(rows, from, now, bucket) {
  const map = new Map(rows.map((r) => [r._id, r]));
  const out = [];
  const cursor = new Date(from);
  if (bucket === "month") cursor.setDate(1);

  while (cursor <= now) {
    const key =
      bucket === "month"
        ? cursor.toISOString().slice(0, 7)
        : cursor.toISOString().slice(0, 10);
    const row = map.get(key);
    out.push({ date: key, revenue: Math.round(row?.revenue || 0), orders: row?.orders || 0 });
    if (bucket === "month") cursor.setMonth(cursor.getMonth() + 1);
    else cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}

async function buildSummary(range) {
  const { now, from, prevFrom, bucket } = getPeriods(range);
  const dateFormat = bucket === "month" ? "%Y-%m" : "%Y-%m-%d";

  const [orderFacet, customers, newCustomers, prevCustomers, productStats, lowStock, sessions, prevSessions] =
    await Promise.all([
      Order.aggregate([
        { $match: { orderDate: { $gte: prevFrom } } },
        {
          $facet: {
            current: [
              { $match: { orderDate: { $gte: from }, orderStatus: notCancelled } },
              { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
            ],
            previous: [
              { $match: { orderDate: { $lt: from }, orderStatus: notCancelled } },
              { $group: { _id: null, revenue: { $sum: "$totalAmount" }, orders: { $sum: 1 } } },
            ],
            statuses: [
              { $match: { orderDate: { $gte: from } } },
              { $group: { _id: { $toLower: "$orderStatus" }, count: { $sum: 1 } } },
            ],
            trend: [
              { $match: { orderDate: { $gte: from }, orderStatus: notCancelled } },
              {
                $group: {
                  _id: { $dateToString: { format: dateFormat, date: "$orderDate" } },
                  revenue: { $sum: "$totalAmount" },
                  orders: { $sum: 1 },
                },
              },
            ],
            topProducts: [
              { $match: { orderDate: { $gte: from }, orderStatus: notCancelled } },
              { $unwind: "$cartItems" },
              {
                $group: {
                  _id: "$cartItems.productId",
                  title: { $last: "$cartItems.title" },
                  image: { $last: "$cartItems.image" },
                  quantity: { $sum: "$cartItems.quantity" },
                  revenue: { $sum: lineTotal },
                },
              },
              { $sort: { revenue: -1 } },
              { $limit: 6 },
            ],
          },
        },
      ]).allowDiskUse(true),
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", createdAt: { $gte: from } }),
      User.countDocuments({ role: "user", createdAt: { $gte: prevFrom, $lt: from } }),
      Product.aggregate([
        { $match: Product.NOT_DELETED },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            outOfStock: { $sum: { $cond: [{ $lte: ["$totalStock", 0] }, 1, 0] } },
            lowStock: { $sum: { $cond: [{ $and: [{ $gt: ["$totalStock", 0] }, { $lte: ["$totalStock", 5] }] }, 1, 0] } },
          },
        },
      ]),
      Product.find({ totalStock: { $lte: 5 }, ...Product.NOT_DELETED }, "title image totalStock price")
        .sort({ totalStock: 1 })
        .limit(8)
        .lean(),
      AnalyticsSession.countDocuments({ startedAt: { $gte: from } }),
      AnalyticsSession.countDocuments({ startedAt: { $gte: prevFrom, $lt: from } }),
    ]);

  const [recentOrders, pendingCount] = await Promise.all([
    Order.find({}, "orderStatus totalAmount orderDate addressInfo.name addressInfo.city")
      .sort({ orderDate: -1 })
      .limit(8)
      .lean(),
    Order.countDocuments({ orderStatus: { $in: ["pending", "Pending"] } }),
  ]);

  const facet = orderFacet[0] || {};
  const cur = facet.current?.[0] || { revenue: 0, orders: 0 };
  const prev = facet.previous?.[0] || { revenue: 0, orders: 0 };
  const aov = cur.orders ? cur.revenue / cur.orders : 0;
  const prevAov = prev.orders ? prev.revenue / prev.orders : 0;
  const conversion = sessions ? (cur.orders / sessions) * 100 : 0;
  const prevConversion = prevSessions ? (prev.orders / prevSessions) * 100 : 0;

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  for (const row of facet.statuses || []) {
    const status = normalizeOrderStatus(row._id);
    if (status) statusCounts[status] += row.count;
  }

  return {
    range,
    from,
    to: now,
    kpis: {
      revenue: { value: Math.round(cur.revenue), change: pctChange(cur.revenue, prev.revenue) },
      orders: { value: cur.orders, change: pctChange(cur.orders, prev.orders) },
      averageOrderValue: { value: Math.round(aov), change: pctChange(aov, prevAov) },
      newCustomers: { value: newCustomers, change: pctChange(newCustomers, prevCustomers) },
      visitors: { value: sessions, change: pctChange(sessions, prevSessions) },
      conversionRate: {
        value: Math.round(conversion * 100) / 100,
        change: Math.round((conversion - prevConversion) * 100) / 100,
      },
    },
    totals: {
      customers,
      products: productStats[0]?.total || 0,
      outOfStock: productStats[0]?.outOfStock || 0,
      lowStock: productStats[0]?.lowStock || 0,
      pendingOrders: pendingCount,
    },
    trend: fillTrend(facet.trend || [], from, now, bucket),
    bucket,
    statusCounts,
    topProducts: (facet.topProducts || []).map((p) => ({ ...p, revenue: Math.round(p.revenue) })),
    lowStockProducts: lowStock,
    recentOrders,
  };
}

// Cached for 60 s per range: the dashboard can be refreshed often without hammering the DB.
const getDashboardSummary = asyncHandler(async (req, res) => {
  const range = RANGES[req.query.range] ? req.query.range : "30d";
  const data = await cache.remember(`dashboard:${range}`, 60 * 1000, () => buildSummary(range));
  res.json({ success: true, data });
});

module.exports = { getDashboardSummary };
