/**
 * Share a plan as a link, with no server storage: the plan (plus the organiser's edits and checklist ticks) is
 * deflated and base64url-encoded into the URL fragment (#…), which browsers never send to the server.
 *
 * Opening a link is untrusted input: the payload is size-capped while inflating and Zod-validated before anything
 * renders. Vendor and product links must be https (same schemas as the catalog), so a crafted link can't inject a
 * javascript: URL.
 */
import { z } from "zod";
import { EventInputSchema, EventPlanSchema, SEVERITIES, TaskPlanSchema, CriticIssueSchema, type PlanResult } from "./schemas";
import { ProductSchema, VendorSchema } from "./catalog/schema";
import type { PlanEdits } from "./planEdits";
import { SHARE_MAX_JSON_BYTES, SHARE_MAX_LINK_CHARS } from "./config";

const text = (n: number) => z.string().max(n);

const FindingSchema = z.object({
  code: text(60),
  severity: z.enum(SEVERITIES),
  taskId: text(12),
  message: text(600),
  evidence: text(600),
  suggestedFix: text(600),
  kind: z.enum(["rule", "heuristic"]),
});

const IssueSchema = z.object({
  id: text(24),
  round: z.number().int().min(0).max(5),
  source: z.enum(["code", "ai"]),
  rule: text(60).optional(),
  taskId: text(12),
  severity: z.enum(SEVERITIES),
  area: text(40),
  description: text(600),
  evidence: text(600),
  suggestedFix: text(600),
  status: z.enum(["open", "resolved", "unresolved"]),
  resolvedInRound: z.number().int().min(0).max(5).optional(),
});

const RoundSchema = z.object({
  round: z.number().int().min(0).max(5),
  codeFindings: z.array(FindingSchema).max(80),
  aiIssues: z.array(CriticIssueSchema).max(20),
  criticSummary: text(800),
  revisedTasks: z.array(text(12)).max(12),
  changeSummary: z.array(text(300)).max(20),
});

const SourcingSchema = z.object({
  city: z.string().max(40).nullable(),
  vendors: z.array(VendorSchema).max(60),
  products: z.array(ProductSchema).max(80),
  suggestedHamper: z
    .object({ items: z.array(z.object({ sourceId: text(60), qty: z.number().int().min(1).max(20) })).max(10), total: z.number(), budget: z.number() })
    .nullable(),
  corrections: z.array(text(300)).max(40),
  live: z
    .object({ city: text(40), queries: z.number(), results: z.number(), proposed: z.number(), verified: z.number(), dropped: z.array(text(200)).max(40), error: text(300).optional() })
    .optional(),
});

const PlanResultSchema = z.object({
  input: EventInputSchema,
  taskPlan: TaskPlanSchema,
  plan: EventPlanSchema,
  status: z.enum(["validated", "compromises", "unresolved"]),
  statusReason: text(800),
  issues: z.array(IssueSchema).max(80),
  rounds: z.array(RoundSchema).max(5),
  compromises: z.array(text(300)).max(20),
  totals: z.object({ allocated: z.number(), contingency: z.number(), total: z.number(), remaining: z.number() }),
  llmCalls: z.number().int().min(0).max(50),
  model: text(80),
  durationMs: z.number().min(0),
  sourcing: SourcingSchema.optional(),
});

const EditsSchema = z.object({
  whatIf: z.object({ guests: z.number().int().min(1).max(100_000).optional(), budget: z.number().positive().max(1_000_000_000).optional() }).optional(),
  swaps: z.record(text(16), text(60)),
  quotes: z.record(text(16), z.object({ amount: z.number().min(0).max(1_000_000_000), vendor: text(120), date: text(10), note: text(300).optional() })),
});

const SharedSchema = z.object({
  v: z.literal(1),
  result: PlanResultSchema,
  edits: EditsSchema.default({ swaps: {}, quotes: {} }),
  ticks: z.record(text(16), z.boolean()).default({}),
});

export type SharedPlan = { result: PlanResult; edits: PlanEdits; ticks: Record<string, boolean> };

/* ---------- bytes <-> base64url ---------- */

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deflate(textIn: string): Promise<Uint8Array> {
  const stream = new Blob([textIn]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Inflate, giving up once the output passes `limit` bytes. */
async function inflate(bytes: Uint8Array, limit: number): Promise<string> {
  const reader = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate")).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw new Error("too large");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.length;
  }
  return new TextDecoder().decode(all);
}

/* ---------- public API ---------- */

const PREFIX = "p1.";

/** The fragment (without '#') that carries a plan. */
export async function encodeShare(p: SharedPlan): Promise<string> {
  return PREFIX + toBase64Url(await deflate(JSON.stringify({ v: 1, ...p })));
}

export type DecodeResult = { ok: true; plan: SharedPlan } | { ok: false; reason: "missing" | "damaged" | "invalid" };

/** Read a shared plan from a URL fragment. Never throws. */
export async function decodeShare(fragment: string): Promise<DecodeResult> {
  const raw = fragment.replace(/^#/, "").trim();
  if (!raw) return { ok: false, reason: "missing" };
  if (!raw.startsWith(PREFIX) || raw.length > SHARE_MAX_LINK_CHARS || !/^[A-Za-z0-9_-]+$/.test(raw.slice(PREFIX.length))) return { ok: false, reason: "damaged" };
  let json: unknown;
  try {
    json = JSON.parse(await inflate(fromBase64Url(raw.slice(PREFIX.length)), SHARE_MAX_JSON_BYTES));
  } catch {
    return { ok: false, reason: "damaged" };
  }
  const parsed = SharedSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  return { ok: true, plan: parsed.data as SharedPlan };
}

/** Full link to the shared-plan page. */
export async function shareUrl(origin: string, p: SharedPlan): Promise<string> {
  return `${origin}/plan/shared#${await encodeShare(p)}`;
}
