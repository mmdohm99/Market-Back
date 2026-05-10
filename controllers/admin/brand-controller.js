const Brand = require("../../models/Brand");

// Get all brands
const getAllBrands = async (req, res) => {
  try {
    const brands = await Brand.find({}).sort({ order: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      data: brands,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching brands",
    });
  }
};

// Get active brands only
const getActiveBrands = async (req, res) => {
  try {
    const brands = await Brand.find({ isActive: true }).sort({
      order: 1,
      createdAt: -1,
    });
    res.status(200).json({
      success: true,
      data: brands,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error fetching active brands",
    });
  }
};

// Create new brand
const createBrand = async (req, res) => {
  try {
    const { name, description, logo, icon, isActive, order, slug } = req.body;

    const brand = new Brand({
      name,
      description,
      logo,
      icon,
      isActive: isActive !== undefined ? isActive : true,
      order: order || 0,
      slug,
    });

    await brand.save();

    res.status(201).json({
      success: true,
      data: brand,
      message: "Brand created successfully",
    });
  } catch (error) {
    console.log(error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Brand with this name already exists",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error creating brand",
    });
  }
};

// Update brand
const updateBrand = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, logo, icon, isActive, order, slug } = req.body;

    const brand = await Brand.findByIdAndUpdate(
      id,
      {
        name,
        description,
        logo,
        icon,
        isActive,
        order,
        slug,
      },
      { new: true, runValidators: true }
    );

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    res.status(200).json({
      success: true,
      data: brand,
      message: "Brand updated successfully",
    });
  } catch (error) {
    console.log(error);
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Brand with this name already exists",
      });
    }
    res.status(500).json({
      success: false,
      message: "Error updating brand",
    });
  }
};

// Delete brand
const deleteBrand = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if brand is being used by any products
    const Product = require("../../models/Product");
    const productsUsingBrand = await Product.find({ brand: id });

    if (productsUsingBrand.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete brand. It is being used by products.",
      });
    }

    const brand = await Brand.findByIdAndDelete(id);

    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Brand deleted successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error deleting brand",
    });
  }
};

// Toggle brand status
const toggleBrandStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const brand = await Brand.findById(id);
    if (!brand) {
      return res.status(404).json({
        success: false,
        message: "Brand not found",
      });
    }

    brand.isActive = !brand.isActive;
    await brand.save();

    res.status(200).json({
      success: true,
      data: brand,
      message: `Brand ${
        brand.isActive ? "activated" : "deactivated"
      } successfully`,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error toggling brand status",
    });
  }
};

module.exports = {
  getAllBrands,
  getActiveBrands,
  createBrand,
  updateBrand,
  deleteBrand,
  toggleBrandStatus,
};
