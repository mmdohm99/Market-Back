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
    // Disabled products stay in the admin but are hidden from the storefront.
    isActive: { type: Boolean, default: true },
    // Soft delete: the document is kept (orders/reviews still reference it)
    // but it is hidden everywhere, admin included.
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Query fragments. `$ne` (not `true`/`false`) so products saved before these
// fields existed still match without a data migration.
ProductSchema.statics.NOT_DELETED = Object.freeze({ isDeleted: { $ne: true } });
ProductSchema.statics.AVAILABLE = Object.freeze({ isDeleted: { $ne: true }, isActive: { $ne: false } });

// Indexes for the storefront filters and sorts.
ProductSchema.index({ category: 1, price: 1 });
ProductSchema.index({ brand: 1, price: 1 });
ProductSchema.index({ price: 1 });
ProductSchema.index({ title: 1 });
ProductSchema.index({ createdAt: -1 });
ProductSchema.index({ soldCount: -1 });
ProductSchema.index({ totalStock: 1 });
ProductSchema.index({ isDeleted: 1, isActive: 1 });

module.exports = mongoose.model("Product", ProductSchema);
