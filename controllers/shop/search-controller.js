const Product = require("../../models/Product");
const Category = require("../../models/Category");
const Brand = require("../../models/Brand");

const searchProducts = async (req, res) => {
  try {
    const { keyword } = req.params;
    const { category = "", brand = "", sortBy = "price-lowtohigh" } = req.query;

    if (!keyword || typeof keyword !== "string") {
      return res.status(400).json({
        success: false,
        message: "Keyword is required and must be in string format",
      });
    }

    const regEx = new RegExp(keyword, "i");

    // Build search query - only search by product title/name
    const createSearchQuery = {
      title: regEx,
    };

    // Add category filter if provided
    if (category.trim() !== "") {
      const categorySlugs = category.split(",").map((slug) => slug.trim());
      const categories = await Category.find({ slug: { $in: categorySlugs } });
      const categoryIds = categories.map((cat) => cat._id);

      if (categoryIds.length > 0) {
        createSearchQuery.category = { $in: categoryIds };
      }
    }

    // Add brand filter if provided
    if (brand.trim() !== "") {
      const brandSlugs = brand.split(",").map((slug) => slug.trim());
      const brands = await Brand.find({ slug: { $in: brandSlugs } });
      const brandIds = brands.map((b) => b._id);

      if (brandIds.length > 0) {
        createSearchQuery.brand = { $in: brandIds };
      }
    }

    // Sorting
    const sortMap = {
      "price-lowtohigh": { price: 1 },
      "price-hightolow": { price: -1 },
      "title-atoz": { title: 1 },
      "title-ztoa": { title: -1 },
    };

    const sort = sortMap[sortBy] || { price: 1 };

    const searchResults = await Product.find(createSearchQuery)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .sort(sort)
      .lean();

    res.status(200).json({
      success: true,
      data: searchResults,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error",
    });
  }
};

module.exports = { searchProducts };
