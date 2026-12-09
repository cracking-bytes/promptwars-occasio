import { describe, expect, it } from "vitest";
import { clientIp, rateLimit } from "@/lib/ratelimit";

describe("rateLimit", () => {
  it("allows up to the limit, then reports when to retry", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("a", 3, 60_000, t0 + i).ok).toBe(true);
    const blocked = rateLimit("a", 3, 60_000, t0 + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });
  it("frees capacity once the window passes", () => {
    const t0 = 2_000_000;
    for (let i = 0; i < 2; i++) rateLimit("b", 2, 1000, t0);
    expect(rateLimit("b", 2, 1000, t0 + 500).ok).toBe(false);
    expect(rateLimit("b", 2, 1000, t0 + 1001).ok).toBe(true);
  });
});

describe("clientIp", () => {
  it("uses the proxy-appended (last) X-Forwarded-For entry, so a forged first entry can't dodge limits", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(new Headers({ "x-real-ip": "192.0.2.9" }))).toBe("192.0.2.9");
    expect(clientIp(new Headers())).toBe("local");
  });
});
