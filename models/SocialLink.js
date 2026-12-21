const mongoose = require("mongoose");
const { softDeletePlugin } = require("./plugins/soft-delete");

const SocialLinkSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

SocialLinkSchema.plugin(softDeletePlugin);

module.exports = mongoose.model("SocialLink", SocialLinkSchema);
