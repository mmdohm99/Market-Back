const express = require("express");
const {
  getActiveSocialLinks,
} = require("../../controllers/common/social-link-controller");

const router = express.Router();

router.get("/", getActiveSocialLinks);

module.exports = router;
