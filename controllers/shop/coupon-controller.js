const asyncHandler = require("../../utils/async-handler");
const { evaluateCoupon } = require("../../services/coupon-service");
const { toNumber } = require("../../utils/validators");

// Preview only: the discount is recalculated from real prices when the order is placed.
const validateCoupon = asyncHandler(async (req, res) => {
  const subtotal = Math.max(0, toNumber(req.body?.subtotal));
  const { coupon, code, discount } = await evaluateCoupon(req.body?.code, subtotal);

  res.json({
    success: true,
    message: "Coupon applied",
    data: {
      code,
      discount,
      type: coupon.type,
      value: coupon.value,
      description: coupon.description,
    },
  });
});

module.exports = { validateCoupon };
