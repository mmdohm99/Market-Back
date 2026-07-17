const Product = require("../../models/Product");
const Category = require("../../models/Category");
const Brand = require("../../models/Brand");
const { normalizeProductImages } = require("../../helpers/product-images");

const getFilteredProducts = async (req, res) => {
  try {
    const { category = "", brand = "", sortBy = "price-lowtohigh" } = req.query;

    let filters = {};

    // --- Category Filter ---
    if (category.trim() !== "") {
      const categorySlugs = category.split(",").map((slug) => slug.trim());
      const categories = await Category.find({ slug: { $in: categorySlugs } });
      const categoryIds = categories.map((cat) => cat._id);

      if (categoryIds.length > 0) {
        filters.category = { $in: categoryIds };
      }
    }

    // --- Brand Filter ---
    if (brand.trim() !== "") {
      const brandSlugs = brand.split(",").map((slug) => slug.trim());
      const brands = await Brand.find({ slug: { $in: brandSlugs } });
      const brandIds = brands.map((b) => b._id);

      if (brandIds.length > 0) {
        filters.brand = { $in: brandIds };
      }
    }

    // --- Sorting ---
    const sortMap = {
      "price-lowtohigh": { price: 1 },
      "price-hightolow": { price: -1 },
      "title-atoz": { title: 1 },
      "title-ztoa": { title: -1 },
    };

    const sort = sortMap[sortBy] || { price: 1 };

    // --- DB Query ---
    const products = await Product.find(filters)
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .sort(sort)
      .lean(); // performance boost

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (e) {
    console.error("getFilteredProducts error:", e);
    return res.status(500).json({
      success: false,
      message: "Some error occurred",
    });
  }
};

const getProductDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id)
      .populate("category", "name slug")
      .populate("brand", "name slug");

    if (!product)
      return res.status(404).json({
        success: false,
        message: "Product not found!",
      });

    const productData = product.toObject();
    const normalizedImages = normalizeProductImages({
      image: productData.image,
      subImages: productData.subImages,
      images: productData.images,
    });

    res.status(200).json({
      success: true,
      data: {
        ...productData,
        ...normalizedImages,
      },
    });
  } catch (e) {
    res.status(500).json({
      success: false,
      message: "Some error occured",
    });
  }
};

module.exports = { getFilteredProducts, getProductDetails };
