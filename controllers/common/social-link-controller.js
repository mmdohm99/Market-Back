const SocialLink = require("../../models/SocialLink");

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
      message: "Error fetching social links",
    });
  }
};

module.exports = {
  getActiveSocialLinks,
};
