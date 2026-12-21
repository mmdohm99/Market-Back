const asyncHandler = require("../../utils/async-handler");
const { notFound, badRequest } = require("../../utils/http-error");
const { isObjectId, pick } = require("../../utils/validators");
const cache = require("../../helpers/cache");

/**
 * Builds the standard admin CRUD handlers (list, listActive, create, update,
 * remove, toggle) for simple "settings" collections such as banners, brands,
 * categories, social links and coupons.
 *
 * Before this factory each of those collections had its own ~150-line
 * controller with the same code copied and pasted.
 *
 * @param {object} options
 * @param {import("mongoose").Model} options.Model
 * @param {string} options.label            Human name used in messages ("Banner").
 * @param {string[]} options.fields         Body keys a client may set.
 * @param {object} [options.sort]           Default sort.
 * @param {(data, ctx) => object|void} [options.prepare]  Validate / normalize input. Throw badRequest to reject.
 * @param {(id) => Promise<void>} [options.beforeDelete]   Throw to block deletion.
 * @param {string[]} [options.cachePrefixes] Cache keys to drop after any write.
 */
function createCrudController({
  Model,
  label,
  fields,
  sort = { order: 1, createdAt: -1 },
  prepare,
  beforeDelete,
  cachePrefixes = ["storefront"],
}) {
  const invalidate = () => cache.invalidate(...cachePrefixes);
  // Models with the soft-delete plugin hide deleted documents everywhere.
  const NOT_DELETED = Model.NOT_DELETED || {};

  const findOrFail = async (id) => {
    if (!isObjectId(id)) throw badRequest("Invalid id");
    const doc = await Model.findOne({ _id: id, ...NOT_DELETED });
    if (!doc) throw notFound(`${label} not found`);
    return doc;
  };

  const list = asyncHandler(async (req, res) => {
    const data = await Model.find({ ...NOT_DELETED }).sort(sort).lean();
    res.json({ success: true, data });
  });

  const listActive = asyncHandler(async (req, res) => {
    const data = await Model.find({ ...NOT_DELETED, isActive: true }).sort(sort).lean();
    res.json({ success: true, data });
  });

  const create = asyncHandler(async (req, res) => {
    let data = pick(req.body, fields);
    data = (await prepare?.(data, { isUpdate: false })) || data;
    const doc = await Model.create(data);
    invalidate();
    res.status(201).json({ success: true, data: doc, message: `${label} created successfully` });
  });

  const update = asyncHandler(async (req, res) => {
    const doc = await findOrFail(req.params.id);
    let data = pick(req.body, fields);
    data = (await prepare?.(data, { isUpdate: true, current: doc })) || data;
    Object.assign(doc, data);
    await doc.save();
    invalidate();
    res.json({ success: true, data: doc, message: `${label} updated successfully` });
  });

  const remove = asyncHandler(async (req, res) => {
    const doc = await findOrFail(req.params.id);
    await beforeDelete?.(doc._id);
    // Soft delete: keep the document (e.g. coupons referenced by past orders).
    if (typeof doc.softDelete === "function") await doc.softDelete();
    else await doc.deleteOne();
    invalidate();
    res.json({ success: true, data: { _id: doc._id }, message: `${label} deleted successfully` });
  });

  // PATCH /:id/toggle  — flips isActive, or sets it when the body has { isActive: true|false }.
  const toggle = asyncHandler(async (req, res) => {
    const doc = await findOrFail(req.params.id);
    const wanted = req.body?.isActive;
    if (wanted !== undefined && typeof wanted !== "boolean") throw badRequest("isActive must be true or false");
    doc.isActive = wanted === undefined ? !doc.isActive : wanted;
    await doc.save();
    invalidate();
    res.json({
      success: true,
      data: doc,
      message: `${label} ${doc.isActive ? "activated" : "deactivated"}`,
    });
  });

  return { list, listActive, create, update, remove, toggle };
}

module.exports = { createCrudController };
