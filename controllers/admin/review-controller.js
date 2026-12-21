const ProductReview = require("../../models/Review");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, notFound } = require("../../utils/http-error");
const { isObjectId, parsePagination, paginationMeta } = require("../../utils/validators");
const { refreshProductRating } = require("../../services/review-service");

const getReviews = asyncHandler(async (req, res) => {
  const paging = parsePagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const filter = {};
  const rating = Number(req.query.rating);
  if (rating >= 1 && rating <= 5) filter.reviewValue = rating;

  const [data, total] = await Promise.all([
    ProductReview.aggregate([
      { $match: filter },
      { $sort: { createdAt: -1, _id: -1 } },
      { $skip: paging.skip },
      { $limit: paging.limit },
      {
        $lookup: {
          from: "products",
          let: { pid: { $convert: { input: "$productId", to: "objectId", onError: null, onNull: null } } },
          pipeline: [{ $match: { $expr: { $eq: ["$_id", "$$pid"] } } }, { $project: { title: 1, image: 1 } }],
          as: "product",
        },
      },
      { $addFields: { product: { $first: "$product" } } },
    ]),
    ProductReview.countDocuments(filter),
  ]);

  res.json({ success: true, data, pagination: paginationMeta(paging, total) });
});

const deleteReview = asyncHandler(async (req, res) => {
  if (!isObjectId(req.params.id)) throw badRequest("Invalid review id");
  const review = await ProductReview.findByIdAndDelete(req.params.id);
  if (!review) throw notFound("Review not found");
  await refreshProductRating(review.productId);
  res.json({ success: true, data: { _id: review._id }, message: "Review deleted" });
});

module.exports = { getReviews, deleteReview };
