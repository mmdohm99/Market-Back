const Product = require("../../models/Product");
const asyncHandler = require("../../utils/async-handler");
const { uploadImageBuffer } = require("../../helpers/cloudinary");
const { normalizeProductImages } = require("../../helpers/product-images");
const { badRequest, notFound } = require("../../utils/http-error");
const { isObjectId, cleanString, toNumber } = require("../../utils/validators");
const { listProducts, invalidateCatalog } = require("../../services/catalog-service");

const ADMIN_FIELDS =
  "title description image images subImages price salePrice totalStock averageReview reviewCount soldCount category brand isActive createdAt";

const handleImageUpload = asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest("Choose an image to upload");
  const result = await uploadImageBuffer(req.file.buffer);
  res.json({
    success: true,
    result: { secure_url: result.secure_url, url: result.url, public_id: result.public_id },
  });
});

function readBoolean(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  throw badRequest("isActive must be true or false");
}

// Reads and validates product fields. Every field is explicit, so values like
// a stock of 0 are saved correctly (the old `value || old` logic ignored them).
function readProduct(body, { partial }) {
  const data = {};

  if (body.title !== undefined) data.title = cleanString(body.title, 200);
  if (body.description !== undefined) data.description = cleanString(body.description, 5000);
  if (body.category !== undefined) data.category = body.category;
  // Brand is optional: an empty value clears it.
  if (body.brand !== undefined) data.brand = body.brand === "" || body.brand === null ? null : body.brand;
  if (body.isActive !== undefined) data.isActive = readBoolean(body.isActive);

  for (const key of ["price", "salePrice", "totalStock"]) {
    if (body[key] === undefined) continue;
    const value = body[key] === "" ? 0 : toNumber(body[key], NaN);
    if (!Number.isFinite(value) || value < 0) throw badRequest(`${key} must be a positive number`);
    data[key] = key === "totalStock" ? Math.floor(value) : value;
  }

  if (!partial) {
    if (!data.title) throw badRequest("Product title is required");
    if (!isObjectId(String(data.category || ""))) throw badRequest("Choose a category");
    if (!isObjectId(String(data.brand || ""))) throw badRequest("Choose a brand");
  }
  if (data.salePrice > 0 && data.price !== undefined && data.salePrice >= data.price) {
    throw badRequest("Sale price must be lower than the regular price");
  }
  return data;
}

const fetchAllProducts = asyncHandler(async (req, res) => {
  const result = await listProducts(req.query, { fields: ADMIN_FIELDS, defaultLimit: 24, includeInactive: true });
  res.json({ success: true, ...result });
});

const addProduct = asyncHandler(async (req, res) => {
  const images = normalizeProductImages(req.body);
  if (!images.image) throw badRequest("Main product image is required");

  const product = await Product.create({ ...readProduct(req.body, { partial: false }), ...images });
  invalidateCatalog();
  res.status(201).json({ success: true, data: product, message: "Product added" });
});

const editProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid product id");

  const product = await Product.findOne({ _id: id, ...Product.NOT_DELETED });
  if (!product) throw notFound("Product not found");

  const images = normalizeProductImages({
    image: req.body.image ?? product.image,
    subImages: req.body.subImages ?? product.subImages,
    images: req.body.images,
  });
  if (!images.image) throw badRequest("Main product image is required");

  Object.assign(product, readProduct(req.body, { partial: true }), images);
  await product.save();
  invalidateCatalog();
  res.json({ success: true, data: product, message: "Product updated" });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid product id");

  // Soft delete: keep the document so past orders and reviews stay intact.
  const product = await Product.findOneAndUpdate(
    { _id: id, ...Product.NOT_DELETED },
    { isDeleted: true, deletedAt: new Date(), isActive: false },
  );
  if (!product) throw notFound("Product not found");
  invalidateCatalog();
  res.json({ success: true, message: "Product deleted" });
});

// Enables or disables a product. Body: { isActive: true | false }.
const setProductStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isObjectId(id)) throw badRequest("Invalid product id");
  if (req.body?.isActive === undefined) throw badRequest("isActive is required");
  const isActive = readBoolean(req.body.isActive);

  const product = await Product.findOneAndUpdate(
    { _id: id, ...Product.NOT_DELETED },
    { isActive },
    { new: true, projection: ADMIN_FIELDS },
  );
  if (!product) throw notFound("Product not found");
  invalidateCatalog();
  res.json({ success: true, data: product, message: isActive ? "Product enabled" : "Product disabled" });
});

module.exports = {
  handleImageUpload,
  addProduct,
  fetchAllProducts,
  editProduct,
  deleteProduct,
  setProductStatus,
};
