const User = require("../../models/User");
const asyncHandler = require("../../utils/async-handler");
const { escapeRegex, parsePagination, paginationMeta } = require("../../utils/validators");
const { CANCELLED_STATUSES } = require("../../constants/order");

// Customers with lifetime order count and spend (cancelled orders excluded).
const getCustomers = asyncHandler(async (req, res) => {
  const paging = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const match = { role: "user" };

  const search = String(req.query.search || "").trim().slice(0, 60);
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    match.$or = [{ userName: regex }, { email: regex }];
  }

  const [data, total] = await Promise.all([
    User.aggregate([
      { $match: match },
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: paging.skip },
      { $limit: paging.limit },
      { $addFields: { idString: { $toString: "$_id" } } },
      {
        $lookup: {
          from: "orders",
          let: { uid: "$idString" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$userId", "$$uid"] },
                orderStatus: { $nin: [...CANCELLED_STATUSES, "Rejected"] },
              },
            },
            {
              $group: {
                _id: null,
                orders: { $sum: 1 },
                spent: { $sum: "$totalAmount" },
                lastOrderAt: { $max: "$orderDate" },
              },
            },
          ],
          as: "stats",
        },
      },
      {
        $project: {
          userName: 1,
          email: 1,
          createdAt: 1,
          orders: { $ifNull: [{ $first: "$stats.orders" }, 0] },
          spent: { $ifNull: [{ $first: "$stats.spent" }, 0] },
          lastOrderAt: { $first: "$stats.lastOrderAt" },
        },
      },
    ]),
    User.countDocuments(match),
  ]);

  res.json({ success: true, data, pagination: paginationMeta(paging, total) });
});

module.exports = { getCustomers };
