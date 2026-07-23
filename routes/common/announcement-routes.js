const express = require("express");
const {
  getSiteAnnouncement,
} = require("../../controllers/common/announcement-controller");

const router = express.Router();

router.get("/", getSiteAnnouncement);

module.exports = router;
