const mongoose = require("mongoose");

const ProductReviewSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    userId: { type: String, required: true },
    userName: String,
    reviewMessage: { type: String, trim: true, maxlength: 1000 },
    reviewValue: { type: Number, min: 1, max: 5, required: true },
  },
  { timestamps: true },
);

ProductReviewSchema.index({ productId: 1, createdAt: -1 });
ProductReviewSchema.index({ productId: 1, userId: 1 }, { unique: true });
ProductReviewSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ProductReview", ProductReviewSchema);
