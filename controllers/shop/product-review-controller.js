const Order = require("../../models/Order");
const ProductReview = require("../../models/Review");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, forbidden, conflict } = require("../../utils/http-error");
const { isObjectId, cleanString } = require("../../utils/validators");
const { refreshProductRating } = require("../../services/review-service");
const { CANCELLED_STATUSES } = require("../../constants/order");

const addProductReview = asyncHandler(async (req, res) => {
  const productId = String(req.body?.productId || "");
  const reviewValue = Math.round(Number(req.body?.reviewValue));
  const reviewMessage = cleanString(req.body?.reviewMessage, 1000);

  if (!isObjectId(productId)) throw badRequest("Invalid product");
  if (!(reviewValue >= 1 && reviewValue <= 5)) throw badRequest("Choose a rating from 1 to 5 stars");
  if (!reviewMessage) throw badRequest("Write a short review");

  const purchased = await Order.exists({
    userId: req.user.id,
    "cartItems.productId": productId,
    orderStatus: { $nin: [...CANCELLED_STATUSES, "Rejected"] },
  });
  if (!purchased) throw forbidden("You can review products you have ordered");

  if (await ProductReview.exists({ productId, userId: req.user.id })) {
    throw conflict("You already reviewed this product");
  }

  const review = await ProductReview.create({
    productId,
    userId: req.user.id,
    userName: req.user.userName,
    reviewMessage,
    reviewValue,
  });

  await refreshProductRating(productId);
  res.status(201).json({ success: true, data: review, message: "Thanks for your review!" });
});

const getProductReviews = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!isObjectId(productId)) throw badRequest("Invalid product");

  const data = await ProductReview.find({ productId })
    .select("userName reviewMessage reviewValue createdAt")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  res.json({ success: true, data });
});

module.exports = { addProductReview, getProductReviews };
