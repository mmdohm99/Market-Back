const mongoose = require("mongoose");

const DEFAULT_ANNOUNCEMENT = Object.freeze({
  text: "حجز الأوردر : 50% من ثمن الأوردر",
  isEnabled: true,
});

const SiteAnnouncementSchema = new mongoose.Schema(
  {
    text: { type: String, default: DEFAULT_ANNOUNCEMENT.text, trim: true },
    isEnabled: { type: Boolean, default: DEFAULT_ANNOUNCEMENT.isEnabled },
  },
  { timestamps: true },
);

const SiteAnnouncement = mongoose.model("SiteAnnouncement", SiteAnnouncementSchema);
SiteAnnouncement.DEFAULT = DEFAULT_ANNOUNCEMENT;

module.exports = SiteAnnouncement;
