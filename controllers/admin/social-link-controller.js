const SocialLink = require("../../models/SocialLink");

const ALLOWED_PLATFORMS = [
  "instagram",
  "whatsapp",
  "tiktok",
  "x",
  "facebook",
  "youtube",
  "linkedin",
  "telegram",
  "snapchat",
  "pinterest",
];

const PLATFORM_LABELS = {
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  tiktok: "TikTok",
  x: "X",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  telegram: "Telegram",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
};

const isValidUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

const getAllSocialLinks = async (req, res) => {
  try {
    const links = await SocialLink.find({}).sort({ order: 1, createdAt: 1 });

    res.status(200).json({
      success: true,
      data: links,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching social links",
    });
  }
};

const getActiveSocialLinks = async (req, res) => {
  try {
    const links = await SocialLink.find({ isActive: true }).sort({
      order: 1,
      createdAt: 1,
    });

    res.status(200).json({
      success: true,
      data: links,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching active social links",
    });
  }
};

const createSocialLink = async (req, res) => {
  try {
    const { platform, label, url, isActive, order } = req.body;
    const normalizedPlatform = platform?.trim().toLowerCase();

    if (!normalizedPlatform || !ALLOWED_PLATFORMS.includes(normalizedPlatform)) {
      return res.status(400).json({
        success: false,
        message: "Invalid social platform",
      });
    }

    if (!url || typeof url !== "string" || !isValidUrl(url.trim())) {
      return res.status(400).json({
        success: false,
        message: "A valid URL is required",
      });
    }

    const link = new SocialLink({
      platform: normalizedPlatform,
      label:
        typeof label === "string" && label.trim()
          ? label.trim()
          : PLATFORM_LABELS[normalizedPlatform],
      url: url.trim(),
      isActive: isActive !== undefined ? isActive === true : true,
      order: typeof order === "number" ? order : 0,
    });

    await link.save();

    res.status(201).json({
      success: true,
      data: link,
      message: "Social link created successfully",
    });
  } catch (error) {
    console.log(error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "A link for this platform already exists",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error creating social link",
    });
  }
};

const updateSocialLink = async (req, res) => {
  try {
    const { id } = req.params;
    const { platform, label, url, isActive, order } = req.body;

    const link = await SocialLink.findById(id);
    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Social link not found",
      });
    }

    if (platform !== undefined) {
      const normalizedPlatform = platform.trim().toLowerCase();
      if (!ALLOWED_PLATFORMS.includes(normalizedPlatform)) {
        return res.status(400).json({
          success: false,
          message: "Invalid social platform",
        });
      }
      link.platform = normalizedPlatform;
    }

    if (label !== undefined) {
      if (typeof label !== "string" || !label.trim()) {
        return res.status(400).json({
          success: false,
          message: "Label must be a non-empty string",
        });
      }
      link.label = label.trim();
    }

    if (url !== undefined) {
      if (typeof url !== "string" || !isValidUrl(url.trim())) {
        return res.status(400).json({
          success: false,
          message: "A valid URL is required",
        });
      }
      link.url = url.trim();
    }

    if (isActive !== undefined) {
      link.isActive = isActive === true;
    }

    if (order !== undefined) {
      link.order = typeof order === "number" ? order : link.order;
    }

    await link.save();

    res.status(200).json({
      success: true,
      data: link,
      message: "Social link updated successfully",
    });
  } catch (error) {
    console.log(error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "A link for this platform already exists",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error updating social link",
    });
  }
};

const deleteSocialLink = async (req, res) => {
  try {
    const { id } = req.params;
    const link = await SocialLink.findByIdAndDelete(id);

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Social link not found",
      });
    }

    res.status(200).json({
      success: true,
      data: link,
      message: "Social link deleted successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error deleting social link",
    });
  }
};

const toggleSocialLinkStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const link = await SocialLink.findById(id);

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Social link not found",
      });
    }

    link.isActive = !link.isActive;
    await link.save();

    res.status(200).json({
      success: true,
      data: link,
      message: "Social link status updated successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error toggling social link status",
    });
  }
};

module.exports = {
  getAllSocialLinks,
  getActiveSocialLinks,
  createSocialLink,
  updateSocialLink,
  deleteSocialLink,
  toggleSocialLinkStatus,
  ALLOWED_PLATFORMS,
  PLATFORM_LABELS,
};
