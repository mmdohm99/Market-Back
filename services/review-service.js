const mongoose = require("mongoose");
const ProductReview = require("../models/Review");
const Product = require("../models/Product");

// Recomputes a product's rating with one aggregation (not by loading every review).
async function refreshProductRating(productId) {
  const [stats] = await ProductReview.aggregate([
    { $match: { productId: String(productId) } },
    { $group: { _id: null, avg: { $avg: "$reviewValue" }, count: { $sum: 1 } } },
  ]);

  if (!mongoose.Types.ObjectId.isValid(productId)) return;
  await Product.updateOne(
    { _id: productId },
    {
      averageReview: stats ? Math.round(stats.avg * 10) / 10 : 0,
      reviewCount: stats?.count || 0,
    },
  );
}

module.exports = { refreshProductRating };
