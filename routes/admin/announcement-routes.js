const express = require("express");
const {
  getSiteAnnouncement,
  upsertSiteAnnouncement,
} = require("../../controllers/admin/announcement-controller");

const router = express.Router();

router.get("/", getSiteAnnouncement);
router.put("/", upsertSiteAnnouncement);

module.exports = router;
