/**
 * Best-effort in-memory rate limiter (per server instance). On serverless this
 * resets on cold start; it is a cost guard against casual abuse, not a security boundary.
 */
import { MAX_CONCURRENT_PLANS, RATE_LIMIT } from "./config";

const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number = RATE_LIMIT.requests, windowMs: number = RATE_LIMIT.windowMs, now = Date.now()): { ok: boolean; retryAfterSec: number } {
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
export const MAX_CONCURRENT = MAX_CONCURRENT_PLANS;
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
