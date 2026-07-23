const express = require("express");
const {
  getAllSocialLinks,
  getActiveSocialLinks,
  createSocialLink,
  updateSocialLink,
  deleteSocialLink,
  toggleSocialLinkStatus,
} = require("../../controllers/admin/social-link-controller");

const router = express.Router();

router.get("/active", getActiveSocialLinks);
router.get("/", getAllSocialLinks);
router.post("/", createSocialLink);
router.put("/:id", updateSocialLink);
router.delete("/:id", deleteSocialLink);
router.patch("/:id/toggle", toggleSocialLinkStatus);

module.exports = router;
