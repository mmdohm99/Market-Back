const mongoose = require("mongoose");
const { softDeletePlugin } = require("./plugins/soft-delete");

const CouponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, default: "" },
    type: { type: String, enum: ["percent", "fixed"], default: "percent" },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    // 0 = unlimited
    maxUses: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

CouponSchema.plugin(softDeletePlugin);

module.exports = mongoose.model("Coupon", CouponSchema);
