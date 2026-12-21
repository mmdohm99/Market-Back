const Address = require("../../models/Address");
const asyncHandler = require("../../utils/async-handler");
const { badRequest, notFound } = require("../../utils/http-error");
const { cleanString, isObjectId } = require("../../utils/validators");

const MAX_ADDRESSES = 3;

function readAddress(body = {}, { partial = false } = {}) {
  const data = {};
  for (const key of ["address", "city", "pincode", "phone", "notes"]) {
    if (body[key] !== undefined) data[key] = cleanString(body[key], key === "notes" ? 500 : 200);
  }
  if (!partial) {
    const missing = ["address", "city", "phone"].filter((key) => !data[key]);
    if (missing.length) throw badRequest(`Missing required fields: ${missing.join(", ")}`);
  }
  return data;
}

const fetchAllAddress = asyncHandler(async (req, res) => {
  const data = await Address.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, data });
});

const addAddress = asyncHandler(async (req, res) => {
  const count = await Address.countDocuments({ userId: req.user.id });
  if (count >= MAX_ADDRESSES) throw badRequest(`You can save up to ${MAX_ADDRESSES} addresses`);

  const data = await Address.create({ ...readAddress(req.body), userId: req.user.id });
  res.status(201).json({ success: true, data });
});

const editAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  if (!isObjectId(addressId)) throw badRequest("Invalid address id");

  const data = await Address.findOneAndUpdate(
    { _id: addressId, userId: req.user.id },
    readAddress(req.body, { partial: true }),
    { new: true, runValidators: true },
  ).lean();
  if (!data) throw notFound("Address not found");
  res.json({ success: true, data });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const { addressId } = req.params;
  if (!isObjectId(addressId)) throw badRequest("Invalid address id");

  const deleted = await Address.findOneAndDelete({ _id: addressId, userId: req.user.id });
  if (!deleted) throw notFound("Address not found");
  res.json({ success: true, message: "Address deleted successfully" });
});

module.exports = { addAddress, editAddress, fetchAllAddress, deleteAddress };
