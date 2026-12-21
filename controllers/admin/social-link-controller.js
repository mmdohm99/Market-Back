const SocialLink = require("../../models/SocialLink");
const { createCrudController } = require("../factories/crud-factory");
const { badRequest } = require("../../utils/http-error");
const { isValidUrl, cleanString, toNumber } = require("../../utils/validators");

const PLATFORM_LABELS = {
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  tiktok: "TikTok",
  x: "X",
  facebook: "Facebook",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  telegram: "Telegram",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
};

module.exports = createCrudController({
  Model: SocialLink,
  label: "Social link",
  fields: ["platform", "label", "url", "isActive", "order"],
  sort: { order: 1, createdAt: 1 },
  prepare: (data, { isUpdate }) => {
    if (data.platform !== undefined || !isUpdate) {
      const platform = cleanString(data.platform).toLowerCase();
      if (!PLATFORM_LABELS[platform]) throw badRequest("Invalid social platform");
      data.platform = platform;
    }
    if (data.url !== undefined || !isUpdate) {
      if (!isValidUrl(cleanString(data.url))) throw badRequest("A valid URL is required");
      data.url = cleanString(data.url);
    }
    if (data.label !== undefined || !isUpdate) {
      data.label = cleanString(data.label) || PLATFORM_LABELS[data.platform];
    }
    if (data.order !== undefined) data.order = toNumber(data.order);
    if (data.isActive !== undefined) data.isActive = data.isActive === true;
    return data;
  },
});
