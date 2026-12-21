const Product = require("../models/Product");
const Order = require("../models/Order");
const { badRequest, conflict } = require("../utils/http-error");
const { isObjectId, cleanString, isEmail } = require("../utils/validators");
const { CANCELLED_STATUSES } = require("../constants/order");
const { evaluateCoupon, consumeCoupon } = require("./coupon-service");

const MAX_LINES = 50;
const MAX_QTY_PER_LINE = 50;
const round = (n) => Math.round(n * 100) / 100;

const effectivePrice = (product) =>
  product.salePrice > 0 ? product.salePrice : product.price;

// Merges duplicate lines and validates ids / quantities from the client.
function normalizeLines(items) {
  if (!Array.isArray(items) || items.length === 0) throw badRequest("Your cart is empty");
  if (items.length > MAX_LINES) throw badRequest("Too many items in one order");

  const merged = new Map();
  for (const item of items) {
    const productId = String(item?.productId || "");
    const quantity = Math.floor(Number(item?.quantity));
    if (!isObjectId(productId) || !Number.isFinite(quantity) || quantity < 1) {
      throw badRequest("Invalid cart item");
    }
    merged.set(productId, Math.min(MAX_QTY_PER_LINE, (merged.get(productId) || 0) + quantity));
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

function normalizeAddress(info = {}) {
  const address = {
    name: cleanString(info.name, 100),
    email: cleanString(info.email, 150).toLowerCase(),
    address: cleanString(info.address, 300),
    apartment: cleanString(info.apartment, 150),
    country: cleanString(info.country, 60) || "Egypt",
    city: cleanString(info.city, 80),
    pincode: cleanString(info.pincode, 20),
    phone: cleanString(info.phone, 30),
    secondaryPhone: cleanString(info.secondaryPhone, 30),
    notes: cleanString(info.notes, 500),
    marketingOptIn: info.marketingOptIn === true,
  };

  const missing = ["name", "phone", "address", "city"].filter((key) => !address[key]);
  if (missing.length) throw badRequest(`Missing required fields: ${missing.join(", ")}`);
  if (address.email && !isEmail(address.email)) throw badRequest("Enter a valid email address");
  if (!/^\+?[0-9\s-]{8,20}$/.test(address.phone)) throw badRequest("Enter a valid phone number");

  return address;
}

// Reserves stock line by line; undoes earlier reservations if a later line fails.
async function reserveStock(lines) {
  const reserved = [];
  for (const line of lines) {
    const result = await Product.updateOne(
      { _id: line.productId, totalStock: { $gte: line.quantity }, ...Product.AVAILABLE },
      { $inc: { totalStock: -line.quantity, soldCount: line.quantity } },
    );
    if (result.modifiedCount !== 1) {
      await releaseStock(reserved);
      throw conflict(`"${line.title}" doesn't have enough stock left`);
    }
    reserved.push(line);
  }
}

async function releaseStock(lines) {
  if (!lines.length) return;
  await Product.bulkWrite(
    lines.map((line) => ({
      updateOne: {
        filter: { _id: line.productId },
        update: { $inc: { totalStock: line.quantity, soldCount: -line.quantity } },
      },
    })),
  );
}

/**
 * Prices an order from the database (never from the client), applies an
 * optional coupon, reserves stock and saves the order.
 */
async function placeOrder({ userId, items, addressInfo, couponCode }) {
  const lines = normalizeLines(items);
  const address = normalizeAddress(addressInfo);

  const products = await Product.find(
    { _id: { $in: lines.map((line) => line.productId) }, ...Product.AVAILABLE },
    "title image price salePrice totalStock",
  ).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const pricedLines = lines.map((line) => {
    const product = byId.get(line.productId);
    if (!product) throw conflict("A product in your cart is no longer available");
    if (product.totalStock < line.quantity) {
      throw conflict(`Only ${product.totalStock} left of "${product.title}"`);
    }
    return {
      productId: line.productId,
      title: product.title,
      image: product.image,
      price: effectivePrice(product),
      quantity: line.quantity,
    };
  });

  const subtotal = round(pricedLines.reduce((sum, l) => sum + l.price * l.quantity, 0));

  let coupon = null;
  let discount = 0;
  if (couponCode) {
    const evaluated = await evaluateCoupon(couponCode, subtotal);
    coupon = evaluated.coupon;
    discount = evaluated.discount;
  }

  await reserveStock(pricedLines);

  if (coupon && !(await consumeCoupon(coupon))) {
    await releaseStock(pricedLines);
    throw badRequest("This coupon has reached its usage limit");
  }

  try {
    return await Order.create({
      userId: userId || null,
      cartItems: pricedLines,
      addressInfo: address,
      orderStatus: "pending",
      paymentMethod: "Cash on Delivery",
      paymentStatus: "pending",
      subtotal,
      discount,
      couponCode: coupon?.code,
      totalAmount: round(subtotal - discount),
      orderDate: new Date(),
    });
  } catch (error) {
    await releaseStock(pricedLines);
    throw error;
  }
}

/**
 * Keeps stock correct when an admin cancels or un-cancels an order.
 */
async function applyStatusStockChange(order, nextStatus) {
  const wasCancelled = CANCELLED_STATUSES.includes(String(order.orderStatus).toLowerCase());
  const willBeCancelled = CANCELLED_STATUSES.includes(nextStatus.toLowerCase());
  const lines = (order.cartItems || []).filter((line) => isObjectId(String(line.productId)));

  if (!wasCancelled && willBeCancelled) {
    await releaseStock(lines);
  } else if (wasCancelled && !willBeCancelled) {
    await reserveStock(lines);
  }
}

module.exports = { placeOrder, applyStatusStockChange, effectivePrice };
