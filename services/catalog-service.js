const Product = require("../models/Product");
const Category = require("../models/Category");
const Brand = require("../models/Brand");
const cache = require("../helpers/cache");
const {
  escapeRegex,
  toNumber,
  parsePagination,
  paginationMeta,
} = require("../utils/validators");

const SORTS = {
  "price-lowtohigh": { price: 1, _id: 1 },
  "price-hightolow": { price: -1, _id: 1 },
  "title-atoz": { title: 1, _id: 1 },
  "title-ztoa": { title: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
  bestselling: { soldCount: -1, createdAt: -1 },
};

// Fields a product card needs. Descriptions and galleries are left out of lists.
const LIST_FIELDS =
  "title image price salePrice totalStock averageReview reviewCount soldCount category brand createdAt";

const splitList = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

// slug -> _id lookups are cached because every filtered request needs them.
async function slugsToIds(Model, slugs) {
  if (!slugs.length) return [];
  const key = `catalog:slugs:${Model.modelName}`;
  const map = await cache.remember(key, 5 * 60 * 1000, async () => {
    const docs = await Model.find({}, "slug").lean();
    return Object.fromEntries(docs.map((doc) => [doc.slug, doc._id]));
  });
  return slugs.map((slug) => map[slug]).filter(Boolean);
}

async function buildFilter(query = {}, { includeInactive = false } = {}) {
  // Soft-deleted products are never listed; disabled ones only in the admin.
  const filter = { ...(includeInactive ? Product.NOT_DELETED : Product.AVAILABLE) };

  if (includeInactive) {
    if (query.status === "active") filter.isActive = { $ne: false };
    if (query.status === "inactive") filter.isActive = false;
  }

  const categorySlugs = splitList(query.category);
  if (categorySlugs.length) {
    const ids = await slugsToIds(Category, categorySlugs);
    // Unknown slugs must return nothing, not the whole catalog.
    filter.category = { $in: ids };
  }

  const brandSlugs = splitList(query.brand);
  if (brandSlugs.length) {
    const ids = await slugsToIds(Brand, brandSlugs);
    filter.brand = { $in: ids };
  }

  const keyword = String(query.keyword || "").trim().slice(0, 80);
  if (keyword) {
    filter.title = { $regex: escapeRegex(keyword), $options: "i" };
  }

  const minPrice = toNumber(query.minPrice, NaN);
  const maxPrice = toNumber(query.maxPrice, NaN);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    filter.price = {};
    if (Number.isFinite(minPrice)) filter.price.$gte = minPrice;
    if (Number.isFinite(maxPrice)) filter.price.$lte = maxPrice;
  }

  if (query.inStock === "true") filter.totalStock = { $gt: 0 };
  if (query.stock === "low") filter.totalStock = { $gt: 0, $lte: 5 };
  if (query.stock === "out") filter.totalStock = { $lte: 0 };

  return filter;
}

/**
 * Paginated product search shared by the storefront and admin.
 * The storefront sees only active products; pass includeInactive for the admin.
 * Returns { data, pagination }.
 */
async function listProducts(
  query = {},
  { fields = LIST_FIELDS, defaultLimit = 24, includeInactive = false } = {},
) {
  const paging = parsePagination(query, { defaultLimit, maxLimit: 100 });
  const filter = await buildFilter(query, { includeInactive });
  const sort = SORTS[query.sortBy] || SORTS.newest;

  const [data, total] = await Promise.all([
    Product.find(filter, fields)
      .sort(sort)
      .skip(paging.skip)
      .limit(paging.limit)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .lean(),
    Product.countDocuments(filter),
  ]);

  return { data, pagination: paginationMeta(paging, total) };
}

function invalidateCatalog() {
  cache.invalidate("catalog:", "products:", "seo:");
}

module.exports = { listProducts, invalidateCatalog, SORTS };
