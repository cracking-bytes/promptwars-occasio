import { describe, expect, it } from "vitest";
import type { NextRequest } from "next/server";
import { POST } from "@/app/api/plan/route";
import { addDays } from "@/lib/schemas";
import { todayIST } from "@/lib/today";

let n = 0;
/** Each request gets its own client IP so rate limiting never leaks between tests. */
function req(body: unknown, headers: Record<string, string> = {}) {
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost/api/plan", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++n}`, ...headers },
    body: raw,
  }) as unknown as NextRequest;
}

const valid = { eventType: "Birthday party", eventDate: addDays(todayIST(), 60), budget: 20000, guests: 30 };

describe("POST /api/plan", () => {
  it("rejects a non-JSON body with 400", async () => {
    const r = await POST(req("not json"));
    expect(r.status).toBe(400);
    expect((await r.json()).error).toMatch(/JSON/);
  });

  it("rejects oversized requests with 413 before parsing", async () => {
    const r = await POST(req(valid, { "content-length": "9000" }));
    expect(r.status).toBe(413);
  });

  it("returns field-level errors for invalid input", async () => {
    const r = await POST(req({ eventType: "x", eventDate: "soon", budget: -5, guests: 2.5 }));
    expect(r.status).toBe(400);
    const body = await r.json();
    const fields = body.fields.map((f: { field: string }) => f.field);
    expect(fields).toEqual(expect.arrayContaining(["eventType", "eventDate", "budget", "guests"]));
  });

  it("rejects past dates and inconsistent functions", async () => {
    const past = await POST(req({ ...valid, eventDate: "2001-01-01" }));
    expect(past.status).toBe(400);
    const fn = await POST(req({ ...valid, durationDays: 1, functions: [{ name: "Sangeet", day: 3, guests: 10 }] }));
    expect(fn.status).toBe(400);
    expect((await fn.json()).error).toMatch(/day 3/);
  });

  it("fails safely (500, no stream) when the server has no API key", async () => {
    const saved = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    const r = await POST(req(valid));
    process.env.GEMINI_API_KEY = saved;
    expect(r.status).toBe(500);
    expect((await r.json()).error).toMatch(/GEMINI_API_KEY/);
  });

  it("rate-limits a single client after 6 plans in 10 minutes", async () => {
    const ip = { "x-forwarded-for": "203.0.113.77" };
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await POST(req(valid, ip))).status);
    expect(statuses.slice(0, 6).every((s) => s !== 429)).toBe(true);
    expect(statuses[6]).toBe(429);
  });
});
