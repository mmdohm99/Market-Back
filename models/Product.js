const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema(
  {
    image: String,
    images: { type: [String], default: [] },
    subImages: { type: [String], default: [] },
    title: { type: String, trim: true },
    description: String,
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
    brand: { type: mongoose.Schema.Types.ObjectId, ref: "Brand", default: null }, // optional
    price: { type: Number, min: 0, default: 0 },
    salePrice: { type: Number, min: 0, default: 0 },
    totalStock: { type: Number, min: 0, default: 0 },
    averageReview: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    // Incremented when an order is placed; powers "Best sellers" sorting cheaply.
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Indexes for the storefront filters and sorts.
ProductSchema.index({ category: 1, price: 1 });
ProductSchema.index({ brand: 1, price: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ title: 1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ soldCount: -1 });
ProductSchema.index({ totalStock: 1 });

module.exports = mongoose.model("Product", ProductSchema);
