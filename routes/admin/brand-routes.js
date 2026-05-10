const express = require("express");
const router = express.Router();
const {
  getAllBrands,
  getActiveBrands,
  createBrand,
  updateBrand,
  deleteBrand,
  toggleBrandStatus,
} = require("../../controllers/admin/brand-controller");

// Public routes (for frontend)
router.get("/active", getActiveBrands);

// Admin routes
router.get("/", getAllBrands);
router.post("/", createBrand);
router.put("/:id", updateBrand);
router.delete("/:id", deleteBrand);
router.patch("/:id/toggle", toggleBrandStatus);

module.exports = router;
