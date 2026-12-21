const mongoose = require("mongoose");
const { slugify } = require("../utils/validators");

const BrandSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    logo: String,
    icon: String,
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

BrandSchema.index({ isActive: 1, order: 1 });

BrandSchema.pre("validate", function setSlug(next) {
  if (this.isModified("name") || !this.slug) this.slug = slugify(this.name);
  next();
});

module.exports = mongoose.model("Brand", BrandSchema);
