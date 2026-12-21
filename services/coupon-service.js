const Coupon = require("../models/Coupon");
const { badRequest } = require("../utils/http-error");

const round = (n) => Math.round(n * 100) / 100;

/**
 * Validates a coupon code against a subtotal and returns the discount.
 * Throws badRequest with a shopper-friendly message when it can't be used.
 */
async function evaluateCoupon(rawCode, subtotal) {
  const code = String(rawCode || "").trim().toUpperCase();
  if (!code) throw badRequest("Enter a coupon code");

  const coupon = await Coupon.findOne({ code, ...Coupon.NOT_DELETED }).lean();
  if (!coupon || !coupon.isActive) throw badRequest("This coupon code is not valid");
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw badRequest("This coupon has expired");
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    throw badRequest("This coupon has reached its usage limit");
  }
  if (subtotal < coupon.minOrderAmount) {
    throw badRequest(`Spend at least ${coupon.minOrderAmount} EGP to use this coupon`);
  }

  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  const discount = round(Math.min(raw, subtotal));

  return { coupon, code, discount };
}

// Atomically consumes one use; returns false if the limit was reached meanwhile.
async function consumeCoupon(coupon) {
  const filter = { _id: coupon._id };
  if (coupon.maxUses > 0) filter.usedCount = { $lt: coupon.maxUses };
  const result = await Coupon.updateOne(filter, { $inc: { usedCount: 1 } });
  return result.modifiedCount === 1;
}

module.exports = { evaluateCoupon, consumeCoupon };
