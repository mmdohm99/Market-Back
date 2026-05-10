const express = require("express");
const {
  upsertThemePalette,
} = require("../../controllers/admin/theme-controller");

const router = express.Router();

router.put("/", upsertThemePalette);

module.exports = router;
