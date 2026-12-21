// Visitor location lookup with a bounded cache (old version grew without limit).
const GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const GEO_CACHE_MAX = 5000;
const EMPTY_GEO = Object.freeze({ country: "", countryCode: "", region: "", city: "" });

const geoCache = new Map();

function getClientIp(req) {
  // `trust proxy` is configured in app.js, so req.ip already honours X-Forwarded-For.
  return (req.ip || req.socket?.remoteAddress || "").replace("::ffff:", "");
}

function isPrivateIp(ip) {
  if (!ip || ip === "::1" || ip === "localhost") return true;
  if (ip.startsWith("10.") || ip.startsWith("127.") || ip.startsWith("192.168.")) return true;
  const match = ip.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function geoFromHeaders(req) {
  const countryCode = String(
    req.headers["cf-ipcountry"] ||
      req.headers["x-vercel-ip-country"] ||
      req.headers["x-country-code"] ||
      "",
  ).toUpperCase();

  if (!countryCode || countryCode === "XX" || countryCode === "T1") return null;

  return {
    country: countryCode,
    countryCode,
    region: String(req.headers["x-vercel-ip-country-region"] || ""),
    city: String(req.headers["cf-ipcity"] || req.headers["x-vercel-ip-city"] || ""),
  };
}

function cacheGeo(ip, data) {
  if (geoCache.size >= GEO_CACHE_MAX) geoCache.delete(geoCache.keys().next().value);
  geoCache.set(ip, { at: Date.now(), data });
}

async function lookupIpGeo(ip) {
  const cached = geoCache.get(ip);
  if (cached && Date.now() - cached.at < GEO_CACHE_TTL_MS) return cached.data;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
    });
    const data = await response.json();
    const result = data?.success
      ? {
          country: data.country || "",
          countryCode: data.country_code || "",
          region: data.region || "",
          city: data.city || "",
        }
      : EMPTY_GEO;
    cacheGeo(ip, result);
    return result;
  } catch {
    return EMPTY_GEO;
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveGeo(req) {
  const fromHeaders = geoFromHeaders(req);
  if (fromHeaders) return fromHeaders;

  const ip = getClientIp(req);
  if (isPrivateIp(ip)) return EMPTY_GEO;
  return lookupIpGeo(ip);
}

module.exports = { resolveGeo, getClientIp };
