// Tiny in-memory limiter (per server instance). Good enough to blunt casual abuse;
// swap for Upstash/Redis if the site gets real traffic.
const hits = new Map<string, number[]>()
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const arr = (hits.get(key) ?? []).filter(t => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  return arr.length <= max
}
