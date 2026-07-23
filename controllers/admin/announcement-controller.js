const SiteAnnouncement = require("../../models/SiteAnnouncement");

const DEFAULT_ANNOUNCEMENT = {
  text: "حجز الأوردر : 50% من ثمن الأوردر",
  isEnabled: true,
};

const getSiteAnnouncement = async (req, res) => {
  try {
    const announcement = await SiteAnnouncement.findOne({}).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: announcement || DEFAULT_ANNOUNCEMENT,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching site announcement",
    });
  }
};

const upsertSiteAnnouncement = async (req, res) => {
  try {
    const { text, isEnabled } = req.body;

    if (text !== undefined && typeof text !== "string") {
      return res.status(400).json({
        success: false,
        message: "Announcement text must be a string",
      });
    }

    if (isEnabled !== undefined && typeof isEnabled !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isEnabled must be true or false",
      });
    }

    const existingAnnouncement = await SiteAnnouncement.findOne({});

    const sanitizedText =
      typeof text === "string"
        ? text.trim()
        : (existingAnnouncement?.text ?? DEFAULT_ANNOUNCEMENT.text);
    const enabled =
      isEnabled !== undefined
        ? isEnabled === true
        : (existingAnnouncement?.isEnabled ?? DEFAULT_ANNOUNCEMENT.isEnabled);

    let savedAnnouncement;
    if (!existingAnnouncement) {
      savedAnnouncement = await SiteAnnouncement.create({
        text: sanitizedText,
        isEnabled: enabled,
      });
    } else {
      existingAnnouncement.text = sanitizedText;
      existingAnnouncement.isEnabled = enabled;
      savedAnnouncement = await existingAnnouncement.save();
    }

    res.status(200).json({
      success: true,
      data: savedAnnouncement,
      message: "Site announcement saved successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error saving site announcement",
    });
  }
};

module.exports = {
  getSiteAnnouncement,
  upsertSiteAnnouncement,
};
