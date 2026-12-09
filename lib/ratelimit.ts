/**
 * Best-effort in-memory rate limiter (per server instance). On serverless this
 * resets on cold start; it is a cost guard against casual abuse, not a security boundary.
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit = 6, windowMs = 10 * 60_000, now = Date.now()): { ok: boolean; retryAfterSec: number } {
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return { ok: false, retryAfterSec: Math.ceil((windowMs - (now - arr[0])) / 1000) };
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear(); // bound memory
  return { ok: true, retryAfterSec: 0 };
}

/** Max concurrent orchestrations per instance (each makes up to ~7 LLM calls). */
let active = 0;
export const MAX_CONCURRENT = 4;
export function tryAcquire(): boolean {
  if (active >= MAX_CONCURRENT) return false;
  active++;
  return true;
}
export function release() {
  active = Math.max(0, active - 1);
}

/**
 * Client IP for rate limiting. Proxies (Cloud Run's front end) APPEND the real client IP to
 * X-Forwarded-For, while anything earlier in the list can be forged by the client, so the last entry is used.
 */
export function clientIp(headers: Headers): string {
  const xff = (headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return xff.at(-1) || headers.get("x-real-ip") || "local";
}
