const express = require("express");
const { optionalAuth } = require("../middleware/auth");
const { trackLimiter } = require("../middleware/rate-limit");
const { trackVisit } = require("../controllers/common/analytics-controller");
const { getSitemap, getRobots, renderForBots } = require("../controllers/common/seo-controller");

const router = express.Router();

router.get("/health", (req, res) => res.json({ status: "ok", uptime: Math.round(process.uptime()) }));

router.use("/auth", require("./auth-routes"));
router.use("/admin", require("./admin-routes"));
router.use("/shop", require("./shop-routes"));
router.use("/common", require("./common-routes"));
router.post("/analytics/track", trackLimiter, optionalAuth, trackVisit);

// SEO (proxied from the storefront domain, see Market-Front/vercel.json)
router.get("/seo/sitemap.xml", getSitemap);
router.get("/seo/robots.txt", getRobots);
router.get("/seo/render", renderForBots);

module.exports = router;
