const express = require("express");
const router = express.Router();
const {
  getAllCategories,
  getActiveCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  toggleCategoryStatus,
} = require("../../controllers/admin/category-controller");

// Public routes (for frontend)
router.get("/active", getActiveCategories);

// Admin routes
router.get("/", getAllCategories);
router.post("/", createCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);
router.patch("/:id/toggle", toggleCategoryStatus);

module.exports = router;
