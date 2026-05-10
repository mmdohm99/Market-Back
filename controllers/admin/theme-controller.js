const ThemePalette = require("../../models/ThemePalette");

const isValidHex = (value) => /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/.test(value);

const normalizeHex = (value) => {
  const cleaned = value.trim().toLowerCase();
  if (cleaned.length === 4) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  return cleaned;
};

const upsertThemePalette = async (req, res) => {
  try {
    const {
      primary,
      secondary,
      accent,
      background,
      foreground,
      logo,
      darkMode,
      allowDarkMode,
      fontHeading,
      fontBody,
    } = req.body;
    const paletteValues = { primary, secondary, accent, background, foreground };

    const allValid = Object.values(paletteValues).every(
      (color) => typeof color === "string" && isValidHex(color.trim())
    );

    if (!allValid) {
      return res.status(400).json({
        success: false,
        message: "All colors must be valid hex values like #fff or #AABBCC",
      });
    }

    const normalizedPalette = Object.fromEntries(
      Object.entries(paletteValues).map(([key, color]) => [key, normalizeHex(color)])
    );

    if (logo !== undefined && typeof logo !== "string") {
      return res.status(400).json({
        success: false,
        message: "Logo must be a URL string",
      });
    }

    const sanitizedLogo = typeof logo === "string" ? logo.trim() : "";

    if (darkMode !== undefined && typeof darkMode !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Dark mode must be true or false",
      });
    }

    if (allowDarkMode !== undefined && typeof allowDarkMode !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Allow dark mode must be true or false",
      });
    }

    if (fontHeading !== undefined && typeof fontHeading !== "string") {
      return res.status(400).json({
        success: false,
        message: "Heading font must be a string",
      });
    }

    if (fontBody !== undefined && typeof fontBody !== "string") {
      return res.status(400).json({
        success: false,
        message: "Body font must be a string",
      });
    }

    const sanitizedHeadingFont =
      typeof fontHeading === "string" && fontHeading.trim()
        ? fontHeading.trim()
        : '"Cormorant Garamond", "Georgia", serif';

    const sanitizedBodyFont =
      typeof fontBody === "string" && fontBody.trim()
        ? fontBody.trim()
        : '"DM Sans", "Segoe UI", system-ui, sans-serif';

    const existingPalette = await ThemePalette.findOne({});

    let savedPalette;
    if (!existingPalette) {
      savedPalette = await ThemePalette.create({
        ...normalizedPalette,
        darkMode: darkMode === true,
        allowDarkMode: allowDarkMode === true,
        fontHeading: sanitizedHeadingFont,
        fontBody: sanitizedBodyFont,
        logo: sanitizedLogo,
      });
    } else {
      existingPalette.primary = normalizedPalette.primary;
      existingPalette.secondary = normalizedPalette.secondary;
      existingPalette.accent = normalizedPalette.accent;
      existingPalette.background = normalizedPalette.background;
      existingPalette.foreground = normalizedPalette.foreground;
      existingPalette.darkMode = darkMode === true;
      existingPalette.allowDarkMode = allowDarkMode === true;
      existingPalette.fontHeading = sanitizedHeadingFont;
      existingPalette.fontBody = sanitizedBodyFont;
      existingPalette.logo = sanitizedLogo;
      savedPalette = await existingPalette.save();
    }

    res.status(200).json({
      success: true,
      data: savedPalette,
      message: "Theme palette saved successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error saving theme palette",
    });
  }
};

module.exports = {
  upsertThemePalette,
};
