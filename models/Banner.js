const mongoose = require("mongoose");
const { softDeletePlugin } = require("./plugins/soft-delete");

const BannerSchema = new mongoose.Schema(
  {
    image: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: String,
    link: String,
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

BannerSchema.index({ isActive: 1, order: 1 });

BannerSchema.plugin(softDeletePlugin);

module.exports = mongoose.model("Banner", BannerSchema);
