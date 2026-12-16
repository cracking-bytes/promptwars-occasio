// Captures README screenshots of the site pages and the organiser tools (dashboard, share link, WhatsApp reminders)
// with no model calls: a recorded real run (docs/runs) is loaded as a saved plan in the browser.
// Usage: node scripts/screenshots-site.mjs <base-url> [run-file]
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const RUN = process.argv[3] ?? "docs/runs/2026-12-15_lucknow_live-lookup.ndjson";
const OUT = "docs/media";
mkdirSync(OUT, { recursive: true });
const W = 1440;
const H = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the saved plan (same shape as lib/savedPlans.ts; form rebuilt like lib/planForm.ts formFromInput) ----
const events = readFileSync(RUN, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const result = events.find((e) => e.type === "result").result;
const i = result.input;
const s = (n) => (n ? String(n) : "");
const form = {
  category: i.category ?? "custom", eventType: i.eventType, eventDate: i.eventDate, budget: String(i.budget), guests: String(i.guests),
  currency: i.currency ?? "INR", location: i.location ?? "", durationDays: String(i.durationDays ?? 1), startTime: i.startTime ?? "10:00",
  endTime: i.endTime ?? "18:00", preferences: i.preferences ?? "", traditions: i.traditions ?? "",
  functions: (i.functions ?? []).map((f) => ({ name: f.name, day: String(f.day), guests: String(f.guests), budget: f.budget ? String(f.budget) : "" })),
  outstationGuests: s(i.outstationGuests), needsTransport: !!i.needsTransport, familyRoles: i.familyRoles ?? "",
  trackVendorPayments: !!i.trackVendorPayments, wantsHampers: !!i.wantsHampers, hamperCount: s(i.hamperCount), hamperNotes: i.hamperNotes ?? "", liveLookup: !!i.liveLookup,
};
const saved = [{ id: "readme", title: i.eventType, createdAt: Date.now(), form, result, events: events.filter((e) => e.type !== "result") }];

// ---- Chrome DevTools Protocol ----
const chrome = spawn("chromium", ["--headless=new", "--remote-debugging-port=9336", `--user-data-dir=${mkdtempSync(join(tmpdir(), "occ-"))}`, `--window-size=${W},${H}`, "--hide-scrollbars", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "about:blank"], { stdio: "ignore" });
let targets = [];
for (let n = 0; n < 60 && !targets.some((t) => t.type === "page"); n++) {
  await sleep(500);
  try { targets = await (await fetch("http://127.0.0.1:9336/json")).json(); } catch {}
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? d.error); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const n = ++id; pending.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expr) => (await send("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true })).result?.value;
const go = async (path, wait = 5000) => { await send("Page.navigate", { url: path.startsWith("http") ? path : BASE + path }); await sleep(wait); };
const shot = async (name) => {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64"));
  console.log("saved", name);
};
const scrollTo = (expr, offset = 90) => js(`const el=${expr}; if(!el) return false; el.scrollIntoView({block:'start'}); scrollBy(0,-${offset}); return true`);
const byText = (sel, text) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(text)}))`;

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });

await go("/", 1500);
await js(`sessionStorage.setItem("occasio-intro","1"); localStorage.setItem("occasio-mode","user"); localStorage.setItem("occasio-plans", ${JSON.stringify(JSON.stringify(saved))}); return 1`);

// ---- site ----
await go("/", 12000);
console.log("webgl2:", await js(`return !!document.createElement('canvas').getContext('webgl2')`));
await shot("home-hero");
await scrollTo(byText("h2", "Real prices. Real products"));
await sleep(2500);
await shot("home-real-prices");
await scrollTo(byText("h2", "AI planning is easy"));
await sleep(2500);
await shot("home-why-occasio");
await go("/how-it-works", 6000);
await shot("how-it-works");
await go("/team", 6000);
await shot("team");
await js(`document.querySelector('footer').scrollIntoView({block:'end'}); return 1`);
await sleep(1500);
await shot("footer");

// ---- event dashboard page ----
await go("/dashboard", 7000);
await shot("dashboard");

// ---- the plan: dashboard tab, checklist reminders, share link ----
await go("/plan?id=readme", 7000);
await scrollTo(`document.querySelector('[role=tablist]')`, 120);
await sleep(1200);
await shot("results-overview");
await js(`${byText("[role=tab]", "Checklist")}.click(); return 1`);
await sleep(1000);
await scrollTo(`document.querySelector('[role=tablist]')`, 120);
await sleep(600);
await shot("results-checklist");
await js(`${byText("button", "Share plan")}.click(); return 1`);
await sleep(1500);
await scrollTo(`document.getElementById('share-panel')`, 260);
await sleep(600);
await shot("share-link");
const link = await js(`return document.querySelector('input[aria-label="Share link"]').value`);
console.log("share link length:", link.length);

// open the link as a recipient would (fresh storage)
await js(`localStorage.clear(); return 1`);
await go(link, 7000);
await shot("shared-plan");

ws.close();
chrome.kill();
