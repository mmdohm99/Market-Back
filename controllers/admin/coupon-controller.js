const Coupon = require("../../models/Coupon");
const { createCrudController } = require("../factories/crud-factory");
const { badRequest } = require("../../utils/http-error");
const { cleanString, toNumber } = require("../../utils/validators");

module.exports = createCrudController({
  Model: Coupon,
  label: "Coupon",
  fields: ["code", "description", "type", "value", "minOrderAmount", "maxUses", "expiresAt", "isActive"],
  sort: { createdAt: -1 },
  cachePrefixes: ["coupon"],
  prepare: (data, { isUpdate }) => {
    if (data.code !== undefined || !isUpdate) {
      const code = cleanString(data.code, 40).toUpperCase().replace(/\s+/g, "");
      if (!/^[A-Z0-9_-]{3,40}$/.test(code)) {
        throw badRequest("Code must be 3-40 letters, numbers, - or _");
      }
      data.code = code;
    }
    if (data.type !== undefined && !["percent", "fixed"].includes(data.type)) {
      throw badRequest("Type must be percent or fixed");
    }
    if (data.value !== undefined || !isUpdate) {
      data.value = toNumber(data.value, -1);
      if (data.value <= 0) throw badRequest("Discount value must be greater than 0");
      if ((data.type || "percent") === "percent" && data.value > 100) {
        throw badRequest("A percent discount can't exceed 100");
      }
    }
    if (data.minOrderAmount !== undefined) data.minOrderAmount = Math.max(0, toNumber(data.minOrderAmount));
    if (data.maxUses !== undefined) data.maxUses = Math.max(0, Math.floor(toNumber(data.maxUses)));
    if (data.expiresAt !== undefined) data.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
    if (data.isActive !== undefined) data.isActive = data.isActive === true;
    return data;
  },
});
