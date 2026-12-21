// Lets browsers and CDNs reuse public catalog responses for a short time.
const publicCache = (maxAgeSeconds = 60) => (req, res, next) => {
  if (req.method === "GET") {
    res.set(
      "Cache-Control",
      `public, max-age=${maxAgeSeconds}, stale-while-revalidate=${maxAgeSeconds * 5}`,
    );
  }
  next();
};

// Private data (cart, orders, admin) must never be stored by shared caches.
const noStore = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};

module.exports = { publicCache, noStore };
