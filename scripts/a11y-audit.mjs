// Accessibility audit: axe-core (WCAG 2.0/2.1 A + AA) on every page, plus a keyboard-only Tab walkthrough
// that checks every focused element is visibly focused. Usage: node scripts/a11y-audit.mjs <base-url>
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const AXE = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const PAGES = ["/", "/occasions", "/how-it-works", "/team", "/dashboard", "/plan", "/plan?example=wedding", "/no-such-page"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn("chromium", ["--headless=new", "--remote-debugging-port=9336", `--user-data-dir=${mkdtempSync(join(tmpdir(), "a11y-"))}`, "--window-size=1366,900", "about:blank"], { stdio: "ignore" });
let targets = [];
for (let i = 0; i < 60 && !targets.some((t) => t.type === "page"); i++) {
  await sleep(500);
  try { targets = await (await fetch("http://127.0.0.1:9336/json")).json(); } catch {}
}
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d.result); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value;

await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
// returning visitor (intro skipped) with the in-app "Motion: off" switch, so scroll-reveal fades can't skew contrast results
await send("Page.navigate", { url: BASE + "/" });
await sleep(2000);
await js(`sessionStorage.setItem("occasio-intro","1"); localStorage.setItem("occasio-motion","off")`);

let totalViolations = 0;
for (const page of PAGES) {
  await send("Page.navigate", { url: BASE + page });
  await sleep(4500);
  await js(AXE);
  const v = await js(`axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa"] } }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes[0]?.target?.join(" ") })))`);
  // keyboard walkthrough: Tab through the first 25 stops; each must show a visible focus indicator
  await js(`document.activeElement?.blur(); window.scrollTo(0,0)`);
  const invisible = [];
  let stops = 0;
  for (let i = 0; i < 25; i++) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    const f = await js(`(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const visible = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== "none"); return { tag: e.tagName, name: (e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40), visible }; })()`);
    if (!f) continue;
    stops++;
    if (!f.visible) invisible.push(`${f.tag} "${f.name}"`);
  }
  totalViolations += v.length + invisible.length;
  console.log(`\n${page}: ${v.length} axe violation(s), ${stops} keyboard stops, ${invisible.length} without visible focus`);
  for (const x of v) console.log(`  [${x.impact}] ${x.id} (${x.nodes}): ${x.help} → ${x.sample}`);
  for (const x of invisible.slice(0, 5)) console.log(`  [focus] ${x}`);
}
// Results view: seed a real saved plan (from a recorded run) and audit every tab, including the Dashboard
const RUN = process.env.A11Y_RUN ?? "docs/runs/2026-12-15_lucknow_live-lookup.ndjson";
const result = readFileSync(RUN, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).find((e) => e.type === "result")?.result;
if (result) {
  const saved = { id: "a11y", title: result.input.eventType, createdAt: Date.now(), form: { category: result.input.category, eventType: result.input.eventType, eventDate: result.input.eventDate }, result, events: [] };
  await js(`localStorage.setItem("occasio-plans", ${JSON.stringify(JSON.stringify([saved]))})`);
  await send("Page.navigate", { url: BASE + "/plan?id=a11y" });
  await sleep(6000);
  const tabs = (await js(`[...document.querySelectorAll('[role=tab]')].map((t) => t.id)`)) ?? [];
  for (const tab of tabs) {
    await js(`document.getElementById(${JSON.stringify(tab)}).click()`);
    await sleep(800);
    await js(AXE);
    const v = await js(`axe.run(document, { runOnly: { type: "tag", values: ["wcag2a","wcag2aa","wcag21a","wcag21aa"] } }).then(r => r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes[0]?.target?.join(" ") })))`);
    totalViolations += v.length;
    console.log(`\n/plan (saved plan) ${tab}: ${v.length} axe violation(s)`);
    for (const x of v) console.log(`  [${x.impact}] ${x.id} (${x.nodes}): ${x.help} → ${x.sample}`);
  }
}
console.log(`\nTOTAL issues: ${totalViolations}`);
ws.close();
chrome.kill();
