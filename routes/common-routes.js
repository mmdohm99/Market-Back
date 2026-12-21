const express = require("express");
const storefront = require("../controllers/common/storefront-controller");
const { publicCache } = require("../middleware/cache-control");

const router = express.Router();

router.use(publicCache(60));

// One call with everything the shop layout needs.
router.get("/storefront", storefront.getStorefront);

// Individual public endpoints (kept for compatibility, served from the same cache).
router.get("/categories", storefront.getActiveCategories);
router.get("/brands", storefront.getActiveBrands);
router.get("/banners", storefront.getActiveBanners);
router.get("/feature/get", storefront.getFeatureImages);
router.get("/social-links", storefront.getActiveSocialLinks);
router.get("/announcement", storefront.getSiteAnnouncement);
router.get("/theme", storefront.getThemePalette);

module.exports = router;
