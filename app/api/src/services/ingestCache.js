const CACHE_TTL_MS = 5 * 60 * 1000;
const ingestCache = new Map();

export function getCachedIngest(cacheKey) {
  const entry = ingestCache.get(cacheKey);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > CACHE_TTL_MS) {
    ingestCache.delete(cacheKey);
    return null;
  }
  return entry.value;
}

export function setCachedIngest(cacheKey, value) {
  ingestCache.set(cacheKey, {
    createdAt: Date.now(),
    value
  });
}
