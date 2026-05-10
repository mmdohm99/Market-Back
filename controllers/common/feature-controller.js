const Feature = require("../../models/Feature");

const addFeatureImage = async (req, res) => {
  try {
    const { image } = req.body;

    const featureImages = new Feature({ image });
    await featureImages.save();

    res.status(201).json({
      success: true,
      data: featureImages,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const getFeatureImages = async (req, res) => {
  try {
    const images = await Feature.find({}).sort({ order: 1 });

    res.status(200).json({
      success: true,
      data: images,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const deleteFeatureImage = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Feature.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Image not found!",
      });
    }

    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

const reorderFeatureImages = async (req, res) => {
  try {
    const { ids } = req.body; // array of _id strings in the new order

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "ids must be a non-empty array!",
      });
    }

    // Update each document's `order` field to match its new position
    await Promise.all(
      ids.map((id, index) =>
        Feature.findByIdAndUpdate(id, { order: index }, { new: true }),
      ),
    );

    // Return the freshly sorted list
    const sorted = await Feature.find({}).sort({ order: 1 });
    console.log("Sorted features:", sorted);
    res.status(200).json({
      success: true,
      data: sorted,
    });
  } catch (e) {
    console.log(e);
    res.status(500).json({
      success: false,
      message: "Some error occured!",
    });
  }
};

module.exports = {
  addFeatureImage,
  getFeatureImages,
  deleteFeatureImage,
  reorderFeatureImages,
};
