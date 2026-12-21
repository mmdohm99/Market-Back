const express = require("express");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { publicCache, noStore } = require("../middleware/cache-control");
const { checkoutLimiter } = require("../middleware/rate-limit");

const products = require("../controllers/shop/products-controller");
const cart = require("../controllers/shop/cart-controller");
const address = require("../controllers/shop/address-controller");
const order = require("../controllers/shop/order-controller");
const review = require("../controllers/shop/product-review-controller");
const coupon = require("../controllers/shop/coupon-controller");

const router = express.Router();

// Public catalog (cacheable)
router.get("/products/get", publicCache(30), products.getFilteredProducts);
router.get("/products/get/:id", publicCache(30), products.getProductDetails);
router.get("/search/:keyword", publicCache(30), products.searchProducts);
router.get("/review/:productId", publicCache(30), review.getProductReviews);

// Checkout (guests allowed)
router.post("/order/create", noStore, checkoutLimiter, optionalAuth, order.createOrder);
router.post("/coupon/validate", noStore, checkoutLimiter, coupon.validateCoupon);

// Signed-in shopper only. The user id always comes from the session cookie.
router.use(noStore, requireAuth);

router.get("/cart/get", cart.fetchCartItems);
router.post("/cart/add", cart.addToCart);
router.post("/cart/merge", cart.mergeCart);
router.put("/cart/update-cart", cart.updateCartItemQty);
router.delete("/cart/:productId", cart.deleteCartItem);

router.get("/address/get", address.fetchAllAddress);
router.post("/address/add", address.addAddress);
router.put("/address/update/:addressId", address.editAddress);
router.delete("/address/delete/:addressId", address.deleteAddress);

router.get("/order/list", order.getAllOrdersByUser);
router.get("/order/details/:id", order.getOrderDetails);

router.post("/review/add", review.addProductReview);

module.exports = router;
