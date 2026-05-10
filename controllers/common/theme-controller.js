const ThemePalette = require("../../models/ThemePalette");

const getThemePalette = async (req, res) => {
  try {
    const palette = await ThemePalette.findOne({}).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      data: palette || null,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching theme palette",
    });
  }
};

module.exports = {
  getThemePalette,
};
