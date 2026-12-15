import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeShare, encodeShare, shareUrl } from "@/lib/share";
import type { PlanResult } from "@/lib/schemas";
import { formFromInput, toPayload } from "@/lib/planForm";
import { EventInputSchema, EventPlanSchema } from "@/lib/schemas";

/** Every recorded real run's final result. */
const runs: [string, PlanResult][] = readdirSync("docs/runs")
  .filter((f) => f.endsWith(".ndjson"))
  .flatMap((f) => {
    const ev = readFileSync(`docs/runs/${f}`, "utf8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l))
      .find((e) => e.type === "result");
    return ev ? [[f, ev.result as PlanResult] as [string, PlanResult]] : [];
  });

describe("share links", () => {
  it("round-trips every recorded real plan, with edits and ticks", async () => {
    expect(runs.length).toBeGreaterThan(3);
    for (const [name, result] of runs) {
      const edits = { whatIf: { guests: 120 }, swaps: {}, quotes: { B1: { amount: 50_000, vendor: "Raj Caterers", date: "2026-12-16" } } };
      const ticks = { [result.plan.checklist[0].id]: true };
      const frag = await encodeShare({ result, edits, ticks });
      expect(frag, name).toMatch(/^p1\.[A-Za-z0-9_-]+$/);
      expect(frag.length, name).toBeLessThan(16_000);
      const back = await decodeShare("#" + frag);
      expect(back.ok, name).toBe(true);
      if (!back.ok) continue;
      expect(back.plan.result.plan).toEqual(EventPlanSchema.parse(result.plan)); // older runs gain the newer defaults
      expect(back.plan.result.status).toBe(result.status);
      expect(back.plan.result.issues).toEqual(result.issues);
      expect(back.plan.edits).toEqual(edits);
      expect(back.plan.ticks).toEqual(ticks);
    }
  });

  it("builds a link to the shared page with the plan in the fragment", async () => {
    const url = await shareUrl("https://occasio.example", { result: runs[0][1], edits: { swaps: {}, quotes: {} }, ticks: {} });
    expect(url).toMatch(/^https:\/\/occasio\.example\/plan\/shared#p1\./);
  });

  it("rejects missing, damaged and tampered links without throwing", async () => {
    expect(await decodeShare("")).toEqual({ ok: false, reason: "missing" });
    expect(await decodeShare("#hello")).toEqual({ ok: false, reason: "damaged" });
    expect(await decodeShare("#p1.not/base64!")).toEqual({ ok: false, reason: "damaged" });
    const frag = await encodeShare({ result: runs[0][1], edits: { swaps: {}, quotes: {} }, ticks: {} });
    expect((await decodeShare(frag.slice(0, frag.length / 2))).ok).toBe(false); // truncated in a chat app
  });

  it("refuses a well-formed link whose plan carries a non-https link", async () => {
    const result = runs.find(([, r]) => r.sourcing?.vendors.length)![1];
    const bad = { ...result, sourcing: { ...result.sourcing!, vendors: [{ ...result.sourcing!.vendors[0], url: "javascript:alert(1)" }] } };
    const frag = await encodeShare({ result: bad, edits: { swaps: {}, quotes: {} }, ticks: {} });
    expect(await decodeShare(frag)).toEqual({ ok: false, reason: "invalid" });
  });

  it("refuses a compression bomb", async () => {
    const huge = JSON.stringify({ v: 1, pad: "x".repeat(2_000_000) });
    const bytes = new Uint8Array(await new Response(new Blob([huge]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    const frag = "p1." + Buffer.from(bytes).toString("base64url");
    expect(frag.length).toBeLessThan(60_000);
    expect(await decodeShare(frag)).toEqual({ ok: false, reason: "damaged" });
  });

  it("rebuilds the planner form from a shared plan's input", () => {
    for (const [, r] of runs) {
      const input = EventInputSchema.parse(r.input); // as decoded from a link
      const back = EventInputSchema.parse(toPayload(formFromInput(input)));
      expect(back).toEqual({ ...input, category: input.category ?? "custom", liveLookup: input.liveLookup || undefined });
    }
  });
});
