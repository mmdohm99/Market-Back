const mongoose = require("mongoose");

const ThemePaletteSchema = new mongoose.Schema(
  {
    primary: {
      type: String,
      required: true,
      default: "#a35f31",
    },
    secondary: {
      type: String,
      required: true,
      default: "#e9e2d8",
    },
    accent: {
      type: String,
      required: true,
      default: "#b88554",
    },
    background: {
      type: String,
      required: true,
      default: "#f9f7f2",
    },
    foreground: {
      type: String,
      required: true,
      default: "#1f1f1f",
    },
    darkMode: {
      type: Boolean,
      default: false,
    },
    allowDarkMode: {
      type: Boolean,
      default: false,
    },
    fontHeading: {
      type: String,
      default: '"Cormorant Garamond", "Georgia", serif',
    },
    fontBody: {
      type: String,
      default: '"DM Sans", "Segoe UI", system-ui, sans-serif',
    },
    logo: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ThemePalette", ThemePaletteSchema);
