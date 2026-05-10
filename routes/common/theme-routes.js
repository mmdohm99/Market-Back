const express = require("express");
const { getThemePalette } = require("../../controllers/common/theme-controller");

const router = express.Router();

router.get("/", getThemePalette);

module.exports = router;
