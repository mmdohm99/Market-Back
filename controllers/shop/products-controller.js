const Product = require("../../models/Product");
const asyncHandler = require("../../utils/async-handler");
const cache = require("../../helpers/cache");
const { notFound, badRequest } = require("../../utils/http-error");
const { isObjectId } = require("../../utils/validators");
const { normalizeProductImages } = require("../../helpers/product-images");
const { listProducts } = require("../../services/catalog-service");

// Identical anonymous catalog queries are served from a 30 s cache,
// which absorbs traffic spikes on the home and listing pages.
const LIST_TTL_MS = 30 * 1000;

const listCacheKey = (query) => {
  const keys = ["category", "brand", "keyword", "sortBy", "page", "limit", "minPrice", "maxPrice", "inStock"];
  return `products:${keys.map((k) => `${k}=${query[k] ?? ""}`).join("&")}`;
};

const getFilteredProducts = asyncHandler(async (req, res) => {
  const result = await cache.remember(listCacheKey(req.query), LIST_TTL_MS, () =>
    listProducts(req.query),
  );
  res.json({ success: true, ...result });
});

// Legacy route /shop/search/:keyword now reuses the same paginated query.
const searchProducts = asyncHandler(async (req, res) => {
  const query = { ...req.query, keyword: req.params.keyword };
  const result = await cache.remember(listCacheKey(query), LIST_TTL_MS, () => listProducts(query));
  res.json({ success: true, ...result });
});

const getProductDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid product id");

  const product = await Product.findOne({ _id: id, ...Product.AVAILABLE })
    .populate("category", "name slug")
    .populate("brand", "name slug")
    .lean();
  if (!product) throw notFound("Product not found");

  res.json({ success: true, data: { ...product, ...normalizeProductImages(product) } });
});

module.exports = { getFilteredProducts, searchProducts, getProductDetails };
