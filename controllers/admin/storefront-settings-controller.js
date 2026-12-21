const Feature = require("../../models/Feature");
const SiteAnnouncement = require("../../models/SiteAnnouncement");
const ThemePalette = require("../../models/ThemePalette");
const asyncHandler = require("../../utils/async-handler");
const cache = require("../../helpers/cache");
const { badRequest, notFound } = require("../../utils/http-error");
const { isObjectId, cleanString } = require("../../utils/validators");

const invalidateStorefront = () => cache.invalidate("storefront");

/* ---------- Announcement bar ---------- */

const getSiteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await SiteAnnouncement.findOne({}).sort({ updatedAt: -1 }).lean();
  res.json({ success: true, data: announcement || SiteAnnouncement.DEFAULT });
});

const upsertSiteAnnouncement = asyncHandler(async (req, res) => {
  const { text, isEnabled } = req.body || {};
  if (text !== undefined && typeof text !== "string") throw badRequest("Announcement text must be a string");
  if (isEnabled !== undefined && typeof isEnabled !== "boolean") throw badRequest("isEnabled must be true or false");

  const update = {};
  if (text !== undefined) update.text = cleanString(text, 300);
  if (isEnabled !== undefined) update.isEnabled = isEnabled;

  const data = await SiteAnnouncement.findOneAndUpdate({}, update, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
    sort: { updatedAt: -1 },
  }).lean();

  invalidateStorefront();
  res.json({ success: true, data, message: "Announcement saved" });
});

/* ---------- Hero feature images ---------- */

const listFeatureImages = asyncHandler(async (req, res) => {
  const data = await Feature.find({}).sort({ order: 1 }).lean();
  res.json({ success: true, data });
});

const addFeatureImage = asyncHandler(async (req, res) => {
  const image = cleanString(req.body?.image, 1000);
  if (!image) throw badRequest("Image URL is required");
  const last = await Feature.findOne({}, "order").sort({ order: -1 }).lean();
  const data = await Feature.create({ image, order: (last?.order ?? -1) + 1 });
  invalidateStorefront();
  res.status(201).json({ success: true, data });
});

const deleteFeatureImage = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw badRequest("Invalid id");
  const data = await Feature.findByIdAndDelete(req.params.id).lean();
  if (!data) throw notFound("Image not found");
  invalidateStorefront();
  res.json({ success: true, data });
});

const reorderFeatureImages = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(isObjectId) : [];
  if (!ids.length) throw badRequest("ids must be a non-empty array");

  // One round trip instead of one update per image.
  await Feature.bulkWrite(
    ids.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { order: index } } })),
  );
  const data = await Feature.find({}).sort({ order: 1 }).lean();
  invalidateStorefront();
  res.json({ success: true, data });
});

/* ---------- Theme palette ---------- */

const HEX = /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/;
const expandHex = (value) => {
  const v = value.trim().toLowerCase();
  return v.length === 4 ? `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}` : v;
};

const upsertThemePalette = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const colors = ["primary", "secondary", "accent", "background", "foreground"];
  const update = {};

  for (const key of colors) {
    if (typeof body[key] !== "string" || !HEX.test(body[key].trim())) {
      throw badRequest("All colors must be valid hex values like #fff or #AABBCC");
    }
    update[key] = expandHex(body[key]);
  }
  for (const key of ["darkMode", "allowDarkMode"]) {
    if (body[key] !== undefined) update[key] = body[key] === true;
  }
  for (const key of ["fontHeading", "fontBody", "logo"]) {
    if (body[key] !== undefined) update[key] = cleanString(body[key], 300);
  }

  const data = await ThemePalette.findOneAndUpdate({}, update, {
    new: true,
    upsert: true,
    setDefaultsOnInsert: true,
  }).lean();
  invalidateStorefront();
  res.json({ success: true, data, message: "Theme saved" });
});

module.exports = {
  getSiteAnnouncement,
  upsertSiteAnnouncement,
  listFeatureImages,
  addFeatureImage,
  deleteFeatureImage,
  reorderFeatureImages,
  upsertThemePalette,
};
