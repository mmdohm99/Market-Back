const { imageUploadUtil } = require("../../helpers/cloudinary");
const { normalizeProductImages } = require("../../helpers/product-images");
const Product = require("../../models/Product");

const handleImageUpload = async (req, res) => {
  try {
    const b64 = Buffer.from(req.file.buffer).toString("base64");
    const url = "data:" + req.file.mimetype + ";base64," + b64;
    const result = await imageUploadUtil(url);

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    console.log(error);
    res.json({
      success: false,
      message: "Error occured",
    });
  }
};

//add a new product
const addProduct = async (req, res) => {
  try {
    const {
      image,
      subImages,
      images,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    const normalizedImages = normalizeProductImages({ image, subImages, images });

    if (!normalizedImages.image) {
      return res.status(400).json({
        success: false,
        message: "Main product image is required",
      });
    }

    const newlyCreatedProduct = new Product({
      image: normalizedImages.image,
      subImages: normalizedImages.subImages,
      images: normalizedImages.images,
      title,
      description: description || "",
      category,
      brand: brand || undefined,
      price,
      salePrice: salePrice === "" || salePrice == null ? 0 : salePrice,
      totalStock,
      averageReview,
    });

    await newlyCreatedProduct.save();
    res.status(201).json({
      success: true,
      data: newlyCreatedProduct,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

//fetch all products
const fetchAllProducts = async (req, res) => {
  try {
    const products = await Product.find({})
      .populate("category", "name slug")
      .populate("brand", "name slug")
      .lean(); // makes the query faster (returns plain JS objects)

    return res.status(200).json({
      success: true,
      data: products,
    });
  } catch (error) {
    console.error("Fetch products error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching products.",
    });
  }
};

//edit a product
const editProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      image,
      subImages,
      images,
      title,
      description,
      category,
      brand,
      price,
      salePrice,
      totalStock,
      averageReview,
    } = req.body;

    let findProduct = await Product.findById(id);
    if (!findProduct)
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });

    const normalizedImages = normalizeProductImages({
      image: image ?? findProduct.image,
      subImages: subImages ?? findProduct.subImages,
      images,
    });

    if (!normalizedImages.image) {
      return res.status(400).json({
        success: false,
        message: "Main product image is required",
      });
    }

    findProduct.image = normalizedImages.image;
    findProduct.subImages = normalizedImages.subImages;
    findProduct.images = normalizedImages.images;

    findProduct.title = title || findProduct.title;
    findProduct.description =
      description === "" ? "" : description || findProduct.description;
    findProduct.category = category || findProduct.category;
    findProduct.brand =
      brand === "" ? undefined : brand || findProduct.brand;
    findProduct.price = price === "" ? 0 : price || findProduct.price;
    findProduct.salePrice =
      salePrice === "" ? 0 : salePrice || findProduct.salePrice;
    findProduct.totalStock = totalStock || findProduct.totalStock;
    findProduct.averageReview = averageReview || findProduct.averageReview;

    await findProduct.save();
    res.status(200).json({
      success: true,
      data: findProduct,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

//delete a product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product)
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });

    res.status(200).json({
      success: true,
      message: "Product delete successfully",
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Error occured",
    });
  }
};

module.exports = {
  handleImageUpload,
  addProduct,
  fetchAllProducts,
  editProduct,
  deleteProduct,
};
