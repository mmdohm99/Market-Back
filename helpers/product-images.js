function normalizeProductImages({ image, subImages, images }) {
  let main = typeof image === "string" ? image.trim() : "";
  let subs = Array.isArray(subImages)
    ? subImages.filter((url) => typeof url === "string" && url.trim() !== "")
    : [];

  if (!main && Array.isArray(images) && images.length > 0) {
    main = images[0];
    subs = images.slice(1);
  }

  subs = subs.filter((url) => url !== main);

  return {
    image: main,
    subImages: subs,
    images: main ? [main, ...subs] : [],
  };
}

module.exports = { normalizeProductImages };
