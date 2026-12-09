// Captures real screenshots + a demo GIF of a live Occasio run via the Chrome DevTools Protocol.
// Usage: node scripts/screenshots.mjs <base-url>
// Output: docs/media/*.png and docs/media/demo.gif
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = "docs/media";
mkdirSync(OUT, { recursive: true });
const W = 1440;
const H = 900;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn("chromium", ["--headless=new", "--remote-debugging-port=9335", `--user-data-dir=${mkdtempSync(join(tmpdir(), "occ-"))}`, `--window-size=${W},${H}`, "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
let targets = [];
for (let i = 0; i < 60 && !targets.some((t) => t.type === "page"); i++) {
  await sleep(500);
  try { targets = await (await fetch("http://127.0.0.1:9335/json")).json(); } catch {}
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result ?? d.error); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => (await send("Runtime.evaluate", { expression: `(async () => { ${expr} })()`, awaitPromise: true, returnByValue: true })).result?.value;
const go = async (path, wait = 4500) => { await send("Page.navigate", { url: BASE + path }); await sleep(wait); };
const shot = async (name, opts = {}) => {
  const { data } = await send("Page.captureScreenshot", { format: "png", ...opts });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64"));
  console.log("saved", name);
};
const frames = [];
const frame = async () => {
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
  frames.push(await sharp(Buffer.from(data, "base64")).resize(960).png().toBuffer());
};
const clickText = (sel, text) => js(`const el=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.textContent.includes(${JSON.stringify(text)})); if(el){el.click(); return true} return false;`);

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });

// skip the once-per-session intro so pages are captured as returning visitors see them
await go("/", 1500);
await js(`sessionStorage.setItem("occasio-intro","1"); localStorage.setItem("occasio-mode","user"); return 1`);

// ---- marketing pages ----
await go("/", 6000);
await shot("home-hero");
await js(`const h=[...document.querySelectorAll('h2')].find(e=>e.textContent.startsWith('AI planning is easy')); h.scrollIntoView({block:'start'}); scrollBy(0,-90); return 1`);
await sleep(1500);
await shot("home-why-occasio");
await go("/occasions");
await shot("occasions");
await go("/how-it-works");
await shot("how-it-works");
await go("/team", 5000);
await shot("team");
await js(`document.querySelector('footer').scrollIntoView({block:'start'}); scrollBy(0,-40); return 1`);
await sleep(1200);
await shot("footer");

// ---- the app: wedding example, user view ----
await go("/plan", 6000);
await shot("planner-step1");
await frame(); await frame();
await clickText("button", "3-day Indian wedding");
await sleep(900);
await shot("planner-review");
await frame(); await frame(); await frame();
// open the Details step via its own Edit link (the 4th "Edit" on the review screen)
await js(`const b=[...document.querySelectorAll('button')].filter(e=>e.textContent.trim()==='Edit'); b[3]?.click(); return b.length`);
await sleep(700);
await shot("planner-details");
await frame(); await frame();
await js(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Review')?.click(); return 1`);
await sleep(700);
await js(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Plan my event')?.click(); return 1`);
let done = false;
for (let i = 0; i < 160 && !done; i++) {
  await sleep(900);
  if (i % 2 === 0) await frame();
  if (i === 8) await shot("planner-progress");
  done = await js(`return !!document.querySelector('[role=status]') || document.body.innerText.includes("Try again")`);
}
await sleep(1500);
await js(`scrollTo(0,0); return 1`);
await shot("results-overview");
await frame(); await frame(); await frame();
await js(`document.querySelector('[role=tablist]')?.scrollIntoView({block:'start'}); scrollBy(0,-120); return 1`);
await sleep(500);
await shot("results-budget");
await frame(); await frame();
for (const [tab, name] of [["Schedule", "results-schedule"], ["Checklist", "results-checklist"], ["Hampers", "results-hampers"]]) {
  await clickText('[role=tab]', tab);
  await sleep(700);
  await shot(name);
  await frame(); await frame();
}
// ---- judge view on the same plan ----
await js(`localStorage.setItem("occasio-mode","judge"); dispatchEvent(new Event("occasio-mode-change")); return 1`);
await sleep(900);
await js(`scrollTo(0,0); return 1`);
await shot("judge-overview");
await frame(); await frame(); await frame();
await clickText('[role=tab]', "Audit");
await sleep(700);
await js(`document.querySelector('[role=tablist]')?.scrollIntoView({block:'start'}); scrollBy(0,-120); return 1`);
await sleep(500);
await shot("judge-audit");
await frame(); await frame(); await frame();
await js(`[...document.querySelectorAll('summary')].find(s=>s.textContent.includes('Agent transcript'))?.scrollIntoView({block:'start'}); scrollBy(0,-100); return 1`);
await sleep(800);
await shot("judge-transcript");
await frame(); await frame(); await frame(); await frame();
console.log("status:", await js(`return document.querySelector('[role=status]')?.innerText`));

// 404 page
await go("/this-page-rsvpd-maybe", 3500);
await shot("error-404");

// ---- demo GIF ----
try {
  await sharp(frames, { join: { animated: true } }).gif({ delay: frames.map(() => 650), loop: 0, effort: 7 }).toFile(`${OUT}/demo.gif`);
  console.log("saved demo.gif with", frames.length, "frames");
} catch (e) {
  console.log("gif failed:", e.message);
}
ws.close();
chrome.kill();
