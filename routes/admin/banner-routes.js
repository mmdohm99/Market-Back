const express = require("express");
const router = express.Router();
const {
  getAllBanners,
  getActiveBanners,
  createBanner,
  updateBanner,
  deleteBanner,
  toggleBannerStatus,
} = require("../../controllers/admin/banner-controller");

// Public routes (for frontend)
router.get("/active", getActiveBanners);

// Admin routes
router.get("/", getAllBanners);
router.post("/", createBanner);
router.put("/:id", updateBanner);
router.delete("/:id", deleteBanner);
router.patch("/:id/toggle", toggleBannerStatus);

module.exports = router;
