const Cart = require("../../models/Cart");
const Product = require("../../models/Product");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, notFound } = require("../../utils/http-error");
const { isObjectId } = require("../../utils/validators");

const PRODUCT_FIELDS = "image title price salePrice totalStock";
const MAX_QTY = 50;

// Shapes a cart for the client. Items whose product was deleted or disabled are dropped.
async function toCartResponse(cart) {
  if (!cart) return { items: [] };
  await cart.populate({ path: "items.productId", select: PRODUCT_FIELDS, match: Product.AVAILABLE });

  const validItems = cart.items.filter((item) => item.productId);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({ productId: item.productId._id, quantity: item.quantity }));
    await cart.save();
  }

  return {
    _id: cart._id,
    userId: cart.userId,
    items: validItems.map(({ productId: product, quantity }) => ({
      productId: String(product._id),
      image: product.image,
      title: product.title,
      price: product.price,
      salePrice: product.salePrice,
      totalStock: product.totalStock,
      quantity: Math.min(quantity, product.totalStock || quantity),
    })),
  };
}

function readLine(body) {
  const productId = String(body?.productId || "");
  const quantity = Math.floor(Number(body?.quantity));
  if (!isObjectId(productId)) throw badRequest("Invalid product");
  if (!Number.isFinite(quantity) || quantity < 1) throw badRequest("Quantity must be at least 1");
  return { productId, quantity };
}

async function getOrCreateCart(userId) {
  return (await Cart.findOne({ userId })) || new Cart({ userId, items: [] });
}

const fetchCartItems = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user.id });
  res.json({ success: true, data: await toCartResponse(cart) });
});

const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = readLine(req.body);
  const product = await Product.findOne({ _id: productId, ...Product.AVAILABLE }, "totalStock title").lean();
  if (!product) throw notFound("Product not found");

  const cart = await getOrCreateCart(req.user.id);
  const existing = cart.items.find((item) => String(item.productId) === productId);
  const nextQty = (existing?.quantity || 0) + quantity;

  if (nextQty > product.totalStock) {
    throw badRequest(`Only ${product.totalStock} of "${product.title}" available`);
  }

  if (existing) existing.quantity = Math.min(nextQty, MAX_QTY);
  else cart.items.push({ productId, quantity: Math.min(quantity, MAX_QTY) });

  await cart.save();
  res.json({ success: true, data: await toCartResponse(cart) });
});

const updateCartItemQty = asyncHandler(async (req, res) => {
  const { productId, quantity } = readLine(req.body);
  const cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) throw notFound("Cart not found");

  const item = cart.items.find((line) => String(line.productId) === productId);
  if (!item) throw notFound("Item is not in your cart");

  const product = await Product.findOne({ _id: productId, ...Product.AVAILABLE }, "totalStock title").lean();
  if (!product) throw notFound("Product is no longer available");
  if (quantity > product.totalStock) {
    throw badRequest(`Only ${product.totalStock} of "${product.title}" available`);
  }

  item.quantity = Math.min(quantity, MAX_QTY);
  await cart.save();
  res.json({ success: true, data: await toCartResponse(cart) });
});

const deleteCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ userId: req.user.id });
  if (!cart) return res.json({ success: true, data: { items: [] } });

  cart.items = cart.items.filter((item) => String(item.productId) !== productId);
  await cart.save();
  res.json({ success: true, data: await toCartResponse(cart) });
});

// Merges the guest (localStorage) cart in one request after sign-in.
const mergeCart = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
  const lines = incoming
    .map((item) => ({ productId: String(item?.productId || ""), quantity: Math.floor(Number(item?.quantity)) }))
    .filter((line) => isObjectId(line.productId) && line.quantity > 0);

  const cart = await getOrCreateCart(req.user.id);

  if (lines.length) {
    const products = await Product.find(
      { _id: { $in: lines.map((l) => l.productId) }, ...Product.AVAILABLE },
      "totalStock",
    ).lean();
    const stock = new Map(products.map((p) => [String(p._id), p.totalStock]));

    for (const line of lines) {
      if (!stock.has(line.productId)) continue;
      const existing = cart.items.find((item) => String(item.productId) === line.productId);
      const qty = Math.min((existing?.quantity || 0) + line.quantity, stock.get(line.productId), MAX_QTY);
      if (qty < 1) continue;
      if (existing) existing.quantity = qty;
      else cart.items.push({ productId: line.productId, quantity: qty });
    }
    await cart.save();
  }

  res.json({ success: true, data: await toCartResponse(cart.isNew ? null : cart) });
});

module.exports = { addToCart, fetchCartItems, updateCartItemQty, deleteCartItem, mergeCart };
