const Category = require("../../models/Category");
const Brand = require("../../models/Brand");
const Banner = require("../../models/Banner");
const Feature = require("../../models/Feature");
const SocialLink = require("../../models/SocialLink");
const SiteAnnouncement = require("../../models/SiteAnnouncement");
const ThemePalette = require("../../models/ThemePalette");
const asyncHandler = require("../../utils/async-handler");
const cache = require("../../helpers/cache");

const STOREFRONT_TTL_MS = 60 * 1000;

async function loadStorefront() {
  const [categories, brands, banners, features, socialLinks, announcement, theme] =
    await Promise.all([
      Category.find({ isActive: true, ...Category.NOT_DELETED }, "name slug icon image description order").sort({ order: 1, createdAt: -1 }).lean(),
      Brand.find({ isActive: true, ...Brand.NOT_DELETED }, "name slug icon logo order").sort({ order: 1, createdAt: -1 }).lean(),
      Banner.find({ isActive: true, ...Banner.NOT_DELETED }, "image title description link order").sort({ order: 1, createdAt: -1 }).lean(),
      Feature.find({}, "image order").sort({ order: 1 }).lean(),
      SocialLink.find({ isActive: true, ...SocialLink.NOT_DELETED }, "platform label url order").sort({ order: 1, createdAt: 1 }).lean(),
      SiteAnnouncement.findOne({}, "text isEnabled").sort({ updatedAt: -1 }).lean(),
      ThemePalette.findOne({}).sort({ updatedAt: -1 }).lean(),
    ]);

  return {
    categories,
    brands,
    banners,
    features,
    socialLinks,
    announcement: announcement || SiteAnnouncement.DEFAULT,
    theme: theme || null,
  };
}

/**
 * Everything the shop layout needs in ONE cached request.
 * Replaces 6+ separate calls the home page and header used to make.
 */
const getStorefront = asyncHandler(async (req, res) => {
  const data = await cache.remember("storefront", STOREFRONT_TTL_MS, loadStorefront);
  res.json({ success: true, data });
});

// Small helpers so the individual public endpoints share the same cache.
const pickFromStorefront = (key) =>
  asyncHandler(async (req, res) => {
    const data = await cache.remember("storefront", STOREFRONT_TTL_MS, loadStorefront);
    res.json({ success: true, data: data[key] });
  });

module.exports = {
  getStorefront,
  getActiveCategories: pickFromStorefront("categories"),
  getActiveBrands: pickFromStorefront("brands"),
  getActiveBanners: pickFromStorefront("banners"),
  getFeatureImages: pickFromStorefront("features"),
  getActiveSocialLinks: pickFromStorefront("socialLinks"),
  getSiteAnnouncement: pickFromStorefront("announcement"),
  getThemePalette: pickFromStorefront("theme"),
};
