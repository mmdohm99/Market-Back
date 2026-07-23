const SiteAnnouncement = require("../../models/SiteAnnouncement");

const DEFAULT_ANNOUNCEMENT = {
  text: "حجز الأوردر : 50% من ثمن الأوردر",
  isEnabled: true,
};

const getSiteAnnouncement = async (req, res) => {
  try {
    const announcement = await SiteAnnouncement.findOne({}).sort({ updatedAt: -1 });
    const data = announcement || DEFAULT_ANNOUNCEMENT;

    res.status(200).json({
      success: true,
      data: {
        text: data.text,
        isEnabled: data.isEnabled,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching site announcement",
    });
  }
};

module.exports = {
  getSiteAnnouncement,
};
