const Brand = require("../../models/Brand");
const Product = require("../../models/Product");
const { createCrudController } = require("../factories/crud-factory");
const { badRequest, conflict } = require("../../utils/http-error");
const { cleanString, toNumber } = require("../../utils/validators");

module.exports = createCrudController({
  Model: Brand,
  label: "Brand",
  fields: ["name", "description", "logo", "icon", "isActive", "order"],
  prepare: (data, { isUpdate }) => {
    if (!isUpdate && !cleanString(data.name)) throw badRequest("Brand name is required");
    if (data.order !== undefined) data.order = toNumber(data.order);
    if (data.isActive !== undefined) data.isActive = data.isActive === true;
    return data;
  },
  beforeDelete: async (id) => {
    if (await Product.exists({ brand: id, ...Product.NOT_DELETED })) {
      throw conflict("This brand is used by products. Move or delete them first.");
    }
  },
});
