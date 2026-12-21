const express = require("express");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { noStore } = require("../middleware/cache-control");
const { upload } = require("../helpers/cloudinary");
const { createCrudRouter } = require("./factories/crud-router");

const products = require("../controllers/admin/products-controller");
const orders = require("../controllers/admin/order-controller");
const customers = require("../controllers/admin/customer-controller");
const reviews = require("../controllers/admin/review-controller");
const dashboard = require("../controllers/admin/dashboard-controller");
const analytics = require("../controllers/admin/analytics-controller");
const settings = require("../controllers/admin/storefront-settings-controller");

const router = express.Router();

// Every admin endpoint requires a signed-in admin. (Previously none did.)
router.use(requireAuth, requireAdmin, noStore);

router.get("/dashboard/summary", dashboard.getDashboardSummary);
router.get("/analytics/summary", analytics.getAnalyticsSummary);

router.post("/products/upload-image", upload.single("my_file"), products.handleImageUpload);
router.get("/products/get", products.fetchAllProducts);
router.post("/products/add", products.addProduct);
router.put("/products/edit/:id", products.editProduct);
router.delete("/products/delete/:id", products.deleteProduct);
router.patch("/products/status/:id", products.setProductStatus);

router.get("/orders/get", orders.getAllOrdersOfAllUsers);
router.get("/orders/export", orders.exportOrders);
router.get("/orders/details/:id", orders.getOrderDetailsForAdmin);
router.put("/orders/update/:id", orders.updateOrderStatus);

router.get("/customers", customers.getCustomers);

router.get("/reviews", reviews.getReviews);
router.delete("/reviews/:id", reviews.deleteReview);

router.use("/banners", createCrudRouter(require("../controllers/admin/banner-controller")));
router.use("/categories", createCrudRouter(require("../controllers/admin/category-controller")));
router.use("/brands", createCrudRouter(require("../controllers/admin/brand-controller")));
router.use("/social-links", createCrudRouter(require("../controllers/admin/social-link-controller")));
router.use("/coupons", createCrudRouter(require("../controllers/admin/coupon-controller")));

router.get("/announcement", settings.getSiteAnnouncement);
router.put("/announcement", settings.upsertSiteAnnouncement);
router.put("/theme", settings.upsertThemePalette);

router.get("/features", settings.listFeatureImages);
router.post("/features", settings.addFeatureImage);
router.put("/features/reorder", settings.reorderFeatureImages);
router.delete("/features/:id", settings.deleteFeatureImage);

module.exports = router;
