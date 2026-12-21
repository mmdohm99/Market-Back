const Banner = require("../../models/Banner");
const { createCrudController } = require("../factories/crud-factory");
const { badRequest } = require("../../utils/http-error");
const { cleanString, toNumber } = require("../../utils/validators");

module.exports = createCrudController({
  Model: Banner,
  label: "Banner",
  fields: ["image", "title", "description", "link", "isActive", "order"],
  prepare: (data, { isUpdate }) => {
    if (!isUpdate && (!data.image || !cleanString(data.title))) {
      throw badRequest("Banner image and title are required");
    }
    if (data.order !== undefined) data.order = toNumber(data.order);
    if (data.isActive !== undefined) data.isActive = data.isActive === true;
    return data;
  },
});
