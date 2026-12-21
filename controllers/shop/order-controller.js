const Order = require("../../models/Order");
const Cart = require("../../models/Cart");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, notFound, forbidden } = require("../../utils/http-error");
const { isObjectId } = require("../../utils/validators");
const { placeOrder } = require("../../services/order-service");

const createOrder = asyncHandler(async (req, res) => {
  const { cartItems, addressInfo, couponCode } = req.body || {};
  const userId = req.user?.id || null;

  const order = await placeOrder({ userId, items: cartItems, addressInfo, couponCode });

  if (userId) await Cart.updateOne({ userId }, { $set: { items: [] } });

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    orderId: order._id,
    data: { _id: order._id, totalAmount: order.totalAmount, discount: order.discount },
  });
});

const getAllOrdersByUser = asyncHandler(async (req, res) => {
  const data = await Order.find({ userId: req.user.id })
    .select("orderStatus totalAmount orderDate cartItems paymentMethod")
    .sort({ orderDate: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, data });
});

const getOrderDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid order id");

  const order = await Order.findById(id).lean();
  if (!order) throw notFound("Order not found");
  if (order.userId !== req.user.id && req.user.role !== "admin") throw forbidden();

  res.json({ success: true, data: order });
});

module.exports = { createOrder, getAllOrdersByUser, getOrderDetails };
