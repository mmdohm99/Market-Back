const mongoose = require("mongoose");
const { softDeletePlugin } = require("./plugins/soft-delete");
const { slugify } = require("../utils/validators");

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    icon: String,
    image: String,
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

CategorySchema.index({ isActive: 1, order: 1 });

CategorySchema.pre("validate", function setSlug(next) {
  if (this.isModified("name") || !this.slug) this.slug = slugify(this.name);
  next();
});

CategorySchema.plugin(softDeletePlugin);

module.exports = mongoose.model("Category", CategorySchema);
