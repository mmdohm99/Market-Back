const Category = require("../../models/Category");
const Product = require("../../models/Product");
const { createCrudController } = require("../factories/crud-factory");
const { badRequest, conflict } = require("../../utils/http-error");
const { cleanString, toNumber } = require("../../utils/validators");

module.exports = createCrudController({
  Model: Category,
  label: "Category",
  fields: ["name", "description", "icon", "image", "isActive", "order"],
  prepare: (data, { isUpdate }) => {
    if (!isUpdate && !cleanString(data.name)) throw badRequest("Category name is required");
    if (data.order !== undefined) data.order = toNumber(data.order);
    if (data.isActive !== undefined) data.isActive = data.isActive === true;
    return data;
  },
  beforeDelete: async (id) => {
    if (await Product.exists({ category: id, ...Product.NOT_DELETED })) {
      throw conflict("This category is used by products. Move or delete them first.");
    }
  },
});
