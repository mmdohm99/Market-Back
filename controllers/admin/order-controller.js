const Order = require("../../models/Order");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, notFound } = require("../../utils/http-error");
const { isObjectId, escapeRegex, parsePagination, paginationMeta } = require("../../utils/validators");
const { ORDER_STATUSES, normalizeOrderStatus } = require("../../constants/order");
const { applyStatusStockChange } = require("../../services/order-service");

// Case-insensitive status match so legacy "Pending" documents are included.
const statusMatch = (status) => ({ $regex: `^${escapeRegex(status)}$`, $options: "i" });

function buildOrderFilter(query) {
  const filter = {};
  const status = normalizeOrderStatus(query.status);
  if (status) filter.orderStatus = statusMatch(status);

  const search = String(query.search || "").trim().slice(0, 60);
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [
      { "addressInfo.name": regex },
      { "addressInfo.phone": regex },
      { "addressInfo.email": regex },
      ...(isObjectId(search) ? [{ _id: search }] : []),
    ];
  }

  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;
  if ((from && !isNaN(from)) || (to && !isNaN(to))) {
    filter.orderDate = {};
    if (from && !isNaN(from)) filter.orderDate.$gte = from;
    if (to && !isNaN(to)) filter.orderDate.$lte = to;
  }
  return filter;
}

const getAllOrdersOfAllUsers = asyncHandler(async (req, res) => {
  const paging = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = buildOrderFilter(req.query);

  const [data, total, counts] = await Promise.all([
    Order.find(filter)
      .select("orderStatus totalAmount orderDate addressInfo.name addressInfo.phone addressInfo.city cartItems.quantity paymentMethod")
      .sort({ orderDate: -1 })
      .skip(paging.skip)
      .limit(paging.limit)
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([{ $group: { _id: { $toLower: "$orderStatus" }, count: { $sum: 1 } } }]),
  ]);

  const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  for (const row of counts) {
    const status = normalizeOrderStatus(row._id);
    if (status) statusCounts[status] += row.count;
  }

  res.json({ success: true, data, pagination: paginationMeta(paging, total), statusCounts });
});

const getOrderDetailsForAdmin = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw badRequest("Invalid order id");
  const order = await Order.findById(req.params.id).lean();
  if (!order) throw notFound("Order not found");
  res.json({ success: true, data: order });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw badRequest("Invalid order id");
  const nextStatus = normalizeOrderStatus(req.body?.orderStatus);
  if (!nextStatus) throw badRequest(`Status must be one of: ${ORDER_STATUSES.join(", ")}`);

  const order = await Order.findById(req.params.id);
  if (!order) throw notFound("Order not found");

  await applyStatusStockChange(order, nextStatus);

  order.orderStatus = nextStatus;
  order.orderUpdateDate = new Date();
  if (nextStatus === "delivered") order.paymentStatus = "paid";
  await order.save();

  res.json({ success: true, data: order, message: "Order status updated" });
});

const csvCell = (value) => {
  const text = value === undefined || value === null ? "" : String(value);
  // Prefix formula characters so spreadsheets don't execute them (CSV injection).
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

// Streams orders as CSV with a cursor, so large exports use constant memory.
const exportOrders = asyncHandler(async (req, res) => {
  const filter = buildOrderFilter(req.query);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="orders-${Date.now()}.csv"`);
  res.write("\uFEFF"); // BOM so Excel reads Arabic text correctly
  res.write(
    ["Order ID", "Date", "Status", "Customer", "Phone", "Email", "City", "Address", "Items", "Subtotal", "Discount", "Coupon", "Total"]
      .map(csvCell)
      .join(",") + "\n",
  );

  const cursor = Order.find(filter).sort({ orderDate: -1 }).lean().cursor();
  for await (const order of cursor) {
    const a = order.addressInfo || {};
    const items = (order.cartItems || []).map((i) => `${i.title} x${i.quantity}`).join(" | ");
    res.write(
      [
        order._id,
        order.orderDate ? new Date(order.orderDate).toISOString() : "",
        order.orderStatus,
        a.name,
        a.phone,
        a.email,
        a.city,
        [a.address, a.apartment].filter(Boolean).join(", "),
        items,
        order.subtotal ?? order.totalAmount,
        order.discount ?? 0,
        order.couponCode || "",
        order.totalAmount,
      ]
        .map(csvCell)
        .join(",") + "\n",
    );
  }
  res.end();
});

module.exports = { getAllOrdersOfAllUsers, getOrderDetailsForAdmin, updateOrderStatus, exportOrders };
