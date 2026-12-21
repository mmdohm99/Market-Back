/**
 * SEO endpoints the storefront domain proxies to (see Market-Front/vercel.json):
 *
 *   /sitemap.xml  -> GET /api/seo/sitemap.xml   every product, category and brand page, EN + AR
 *   /robots.txt   -> GET /api/seo/robots.txt    points crawlers at the sitemap
 *   social bots   -> GET /api/seo/render?path=  tiny HTML with real Open Graph tags, so links
 *                                               shared on WhatsApp / Facebook / Instagram / X
 *                                               show the product photo, name and price
 *                                               (those crawlers don't run JavaScript).
 */
const mongoose = require("mongoose");
const env = require("../../config/env");
const cache = require("../../helpers/cache");
const asyncHandler = require("../../utils/async-handler");
const Product = require("../../models/Product");
const Category = require("../../models/Category");
const Brand = require("../../models/Brand");

const SITEMAP_TTL = 60 * 60 * 1000; // 1 hour
const RENDER_TTL = 10 * 60 * 1000; // 10 minutes
const MAX_SITEMAP_PRODUCTS = 45000; // sitemap limit is 50k URLs per file

const STORE = {
  en: {
    name: "Nodum Gallery",
    title: "Nodum Gallery | Handpicked Fashion & Accessories in Egypt",
    description: "Handpicked fashion, bags and accessories, delivered anywhere in Egypt. Cash on delivery.",
    shop: "Shop all products",
    currency: "EGP",
  },
  ar: {
    name: "نودم جاليري",
    title: "نودم جاليري | أزياء وإكسسوارات مختارة في مصر",
    description: "أزياء وشنط وإكسسوارات مختارة بعناية، توصيل لكل مصر والدفع عند الاستلام.",
    shop: "تسوّقي كل المنتجات",
    currency: "ج.م",
  },
};

const xml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const plain = (text, max = 160) => {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

/** Cloudinary: crop to the 1200×630 social card size, served as JPG (WhatsApp ignores WebP/AVIF). */
const socialImage = (url) =>
  url && url.includes("res.cloudinary.com") && url.includes("/upload/")
    ? url.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,h_630,c_fill,g_auto/")
    : url;

const withLang = (url, lang) => (lang === "ar" ? `${url}${url.includes("?") ? "&" : "?"}lang=ar` : url);

// ---------------------------------------------------------------------------
// Sitemap
// ---------------------------------------------------------------------------
function urlEntry(base, path, { lastmod, changefreq, priority, image, imageTitle } = {}) {
  const en = `${base}${path}`;
  const ar = withLang(en, "ar");
  const alternates = [
    `<xhtml:link rel="alternate" hreflang="en" href="${xml(en)}"/>`,
    `<xhtml:link rel="alternate" hreflang="ar" href="${xml(ar)}"/>`,
    `<xhtml:link rel="alternate" hreflang="x-default" href="${xml(en)}"/>`,
  ].join("");
  const img = image
    ? `<image:image><image:loc>${xml(image)}</image:loc>${imageTitle ? `<image:title>${xml(imageTitle)}</image:title>` : ""}</image:image>`
    : "";
  const meta = [
    lastmod ? `<lastmod>${new Date(lastmod).toISOString()}</lastmod>` : "",
    changefreq ? `<changefreq>${changefreq}</changefreq>` : "",
    priority ? `<priority>${priority}</priority>` : "",
  ].join("");
  // One <url> per language version, each listing both alternates (Google's recommended format).
  return [en, ar].map((loc) => `<url><loc>${xml(loc)}</loc>${meta}${alternates}${img}</url>`).join("");
}

async function buildSitemap() {
  const base = env.siteUrl;
  const [products, categories, brands] = await Promise.all([
    Product.find(Product.AVAILABLE, "title image updatedAt").sort({ updatedAt: -1 }).limit(MAX_SITEMAP_PRODUCTS).lean(),
    Category.find({ isActive: true, ...Category.NOT_DELETED }, "slug updatedAt").lean(),
    Brand.find({ isActive: true, ...Brand.NOT_DELETED }, "slug updatedAt").lean(),
  ]);
  const latest = products[0]?.updatedAt;

  const entries = [
    urlEntry(base, "/shop/home", { lastmod: latest, changefreq: "daily", priority: "1.0" }),
    urlEntry(base, "/shop/listing", { lastmod: latest, changefreq: "daily", priority: "0.9" }),
    ...categories.map((c) =>
      urlEntry(base, `/shop/listing?category=${encodeURIComponent(c.slug)}`, { lastmod: c.updatedAt, changefreq: "weekly", priority: "0.8" }),
    ),
    ...brands.map((b) =>
      urlEntry(base, `/shop/listing?brand=${encodeURIComponent(b.slug)}`, { lastmod: b.updatedAt, changefreq: "weekly", priority: "0.6" }),
    ),
    ...products.map((p) =>
      urlEntry(base, `/shop/product/${p._id}`, {
        lastmod: p.updatedAt,
        changefreq: "weekly",
        priority: "0.7",
        image: p.image,
        imageTitle: p.title,
      }),
    ),
  ];

  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    entries.join("") +
    "</urlset>"
  );
}

const getSitemap = asyncHandler(async (req, res) => {
  const body = await cache.remember("seo:sitemap", SITEMAP_TTL, buildSitemap);
  res.set("Cache-Control", "public, max-age=3600, s-maxage=3600");
  res.type("application/xml").send(body);
});

const getRobots = (req, res) => {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /auth",
    "Disallow: /shop/checkout",
    "Disallow: /shop/account",
    "Disallow: /shop/order-success",
    "Disallow: /unauth-page",
    "Disallow: /*?*keyword=",
    "Disallow: /*?*sortBy=",
    "",
    `Sitemap: ${env.siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
  res.set("Cache-Control", "public, max-age=86400");
  res.type("text/plain").send(body);
};

// ---------------------------------------------------------------------------
// Social preview render
// ---------------------------------------------------------------------------
async function describePath(path, query, lang) {
  const s = STORE[lang];
  const productMatch = path.match(/^\/(?:shop\/)?product\/([a-f0-9]{24})/i);
  if (productMatch && mongoose.isValidObjectId(productMatch[1])) {
    const product = await Product.findOne(
      { _id: productMatch[1], ...Product.AVAILABLE },
      "title description image price salePrice totalStock",
    )
      .populate("brand", "name")
      .lean();
    if (product) {
      const price = product.salePrice > 0 ? product.salePrice : product.price;
      return {
        type: "product",
        title: `${product.title} | ${s.name}`,
        description: plain(product.description) || s.description,
        image: socialImage(product.image),
        price,
        inStock: product.totalStock > 0,
        brand: product.brand?.name,
      };
    }
  }

  if (path.startsWith("/shop/listing")) {
    const slug = query.category || query.brand;
    const Model = query.category ? Category : query.brand ? Brand : null;
    const doc = Model && slug ? await Model.findOne({ slug: String(slug) }, "name description image logo").lean() : null;
    if (doc) {
      return {
        type: "website",
        title: `${doc.name} | ${s.name}`,
        description: plain(doc.description) || s.description,
        image: socialImage(doc.image || doc.logo),
      };
    }
    return { type: "website", title: `${s.shop} | ${s.name}`, description: s.description };
  }

  return { type: "website", title: s.title, description: s.description };
}

function renderHtml({ meta, url, lang }) {
  const s = STORE[lang];
  const image = meta.image || `${env.siteUrl}/nodum.jpg`;
  const tags = [
    `<title>${xml(meta.title)}</title>`,
    `<meta name="description" content="${xml(meta.description)}">`,
    `<link rel="canonical" href="${xml(url)}">`,
    `<meta property="og:site_name" content="${xml(s.name)}">`,
    `<meta property="og:type" content="${meta.type}">`,
    `<meta property="og:url" content="${xml(url)}">`,
    `<meta property="og:title" content="${xml(meta.title)}">`,
    `<meta property="og:description" content="${xml(meta.description)}">`,
    `<meta property="og:image" content="${xml(image)}">`,
    `<meta property="og:image:alt" content="${xml(meta.title)}">`,
    `<meta property="og:locale" content="${lang === "ar" ? "ar_EG" : "en_US"}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${xml(meta.title)}">`,
    `<meta name="twitter:description" content="${xml(meta.description)}">`,
    `<meta name="twitter:image" content="${xml(image)}">`,
  ];
  if (meta.type === "product") {
    tags.push(
      `<meta property="product:price:amount" content="${meta.price}">`,
      `<meta property="product:price:currency" content="EGP">`,
      `<meta property="product:availability" content="${meta.inStock ? "in stock" : "out of stock"}">`,
    );
    if (meta.brand) tags.push(`<meta property="product:brand" content="${xml(meta.brand)}">`);
  }
  return `<!doctype html><html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8">${tags.join("")}</head><body><h1>${xml(meta.title)}</h1><p>${xml(meta.description)}</p><a href="${xml(url)}">${xml(url)}</a></body></html>`;
}

const renderForBots = asyncHandler(async (req, res) => {
  let path = String(req.query.path || "/").split("?")[0];
  if (!path.startsWith("/")) path = `/${path}`;
  const lang = req.query.lang === "ar" ? "ar" : "en";
  const query = { category: req.query.category, brand: req.query.brand };

  const key = `seo:render:${lang}:${path}:${query.category || ""}:${query.brand || ""}`;
  const meta = await cache.remember(key, RENDER_TTL, () => describePath(path, query, lang));

  const search = new URLSearchParams();
  if (query.category) search.set("category", query.category);
  if (query.brand) search.set("brand", query.brand);
  if (lang === "ar") search.set("lang", "ar");
  const url = `${env.siteUrl}${path === "/" ? "/shop/home" : path}${search.toString() ? `?${search}` : ""}`;

  res.set("Cache-Control", "public, max-age=600, s-maxage=600");
  res.type("html").send(renderHtml({ meta, url, lang }));
});

module.exports = { getSitemap, getRobots, renderForBots };
