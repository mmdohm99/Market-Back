/**
 * Small in-process TTL cache for hot, rarely-changing public reads
 * (storefront config, active categories, etc.).
 *
 * - Bounded size, so memory can't grow without limit under heavy traffic.
 * - In-flight de-duplication: 1,000 concurrent requests for a cold key
 *   trigger one database query, not 1,000.
 * - Per process. With several instances, entries expire on their own TTL;
 *   swap this module for Redis if you need instant cross-instance invalidation.
 */
const DEFAULT_TTL_MS = 60 * 1000;
const MAX_ENTRIES = 500;

const store = new Map();
const inflight = new Map();

function get(key) {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
}

function set(key, value, ttlMs = DEFAULT_TTL_MS) {
  if (store.size >= MAX_ENTRIES) {
    // Map keeps insertion order: drop the oldest entry.
    store.delete(store.keys().next().value);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

async function remember(key, ttlMs, loader) {
  const cached = get(key);
  if (cached !== undefined) return cached;
  if (inflight.has(key)) return inflight.get(key);

  const promise = Promise.resolve()
    .then(loader)
    .then((value) => {
      set(key, value, ttlMs);
      return value;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, promise);
  return promise;
}

// Drops every key that starts with one of the prefixes.
function invalidate(...prefixes) {
  for (const key of store.keys()) {
    if (prefixes.some((prefix) => key.startsWith(prefix))) store.delete(key);
  }
}

module.exports = { get, set, remember, invalidate };
