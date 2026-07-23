const mongoose = require("mongoose");

const SiteAnnouncementSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      default: "حجز الأوردر : 50% من ثمن الأوردر",
      trim: true,
    },
    isEnabled: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SiteAnnouncement", SiteAnnouncementSchema);
