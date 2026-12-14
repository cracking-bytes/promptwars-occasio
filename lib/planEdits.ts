/**
 * The organiser's own changes to a finished plan, applied by code (no model call):
 *  - what-if: a different guest count or budget,
 *  - vendor swaps: replace a line's vendor with another verified listing,
 *  - quotes: the real price a vendor quoted, which overrides any estimate or listing.
 * Every number here is computed deterministically and the plan is re-checked by the same validators
 * the orchestrator uses. The AI verdict is NOT recomputed: it belongs to the original plan.
 */
import type { BudgetLine, EventInput, EventPlan, PlanResult, ValidationFinding } from "./schemas";
import type { Vendor } from "./catalog/schema";
import { PRICE_TYPE_LABEL } from "./catalog/schema";
import { budgetTotals, fmtMoney, runAllValidators } from "./validators";

export type Quote = { amount: number; vendor: string; date: string; note?: string };
export type PlanEdits = {
  whatIf?: { guests?: number; budget?: number };
  /** budget line id → vendor id (from the plan's verified listings) */
  swaps: Record<string, string>;
  /** budget line id → quote received */
  quotes: Record<string, Quote>;
};
export const NO_EDITS: PlanEdits = { swaps: {}, quotes: {} };

export type LinePricing = "estimate" | "listed" | "live" | "swapped" | "quoted";

export type EditedResult = {
  result: PlanResult;
  /** Code findings on the edited plan, and those that are new compared with the original plan. */
  findings: ValidationFinding[];
  newFindings: ValidationFinding[];
  blocking: number;
  pricing: Record<string, LinePricing>;
  changes: string[];
  active: boolean;
};

const VENDOR_HINTS: [Vendor["category"], RegExp][] = [
  ["caterer", /cater|food|meal|buffet|dinner|lunch|plate/i],
  ["venue", /venue|hall|banquet|lawn|resort|hotel|rental/i],
  ["decorator", /decor|flower|floral|mandap|stage|lighting/i],
  ["photographer", /photo|video|film|camera/i],
];

/** Which kind of vendor a budget line is for (from its cited vendor, else its wording), if any. */
export function vendorCategoryOf(line: BudgetLine, vendors: Vendor[]): Vendor["category"] | null {
  const cited = vendors.find((v) => v.id === line.sourceId);
  if (cited) return cited.category;
  const text = `${line.category} ${line.item}`;
  // guest stays, rooms and travel are not venue/caterer/decor/photo bookings
  if (/\b(stay|accommodation|rooms?|hotel block|lodging|transport|travel|shuttle|cab|flight)\b/i.test(text)) return null;
  return VENDOR_HINTS.find(([, re]) => re.test(text))?.[0] ?? null;
}

/** Verified listings this line could be swapped to (same vendor category), cheapest first. */
export function swapOptions(line: BudgetLine, vendors: Vendor[]): Vendor[] {
  const cat = vendorCategoryOf(line, vendors);
  if (!cat) return [];
  return vendors.filter((v) => v.category === cat && v.id !== line.sourceId).sort((a, b) => a.priceMin - b.priceMin);
}

const norm = (s: string) => s.toLowerCase().trim();

/**
 * Plates a line pays for: its function's guests when it belongs to one; for an event with several functions,
 * one plate per guest per function; otherwise the event's guest count.
 */
function platesFor(line: BudgetLine, input: EventInput): { plates: number; label: string } {
  const fn = line.function ? input.functions.find((f) => norm(f.name) === norm(line.function)) : undefined;
  if (fn) return { plates: fn.guests, label: `${fn.guests} guests (${fn.name})` };
  if (input.functions.length > 1) {
    const plates = input.functions.reduce((s, f) => s + f.guests, 0);
    return { plates, label: `${plates} plates across ${input.functions.length} functions` };
  }
  return { plates: input.guests, label: `${input.guests} guests` };
}

/**
 * Price of a listing for this line, in code:
 *  - replacing a per-plate listing with another: same plates and menu as planned, scaled by the price ratio;
 *  - per plate otherwise: price × plates; per day: price × days; else the listed "from" price.
 */
export function listedAmount(v: Vendor, line: BudgetLine, input: EventInput, from?: Vendor): { amount: number; quantity: number; how: string } {
  const m = (n: number) => fmtMoney(n, input.currency);
  if (v.priceType === "per_plate" && from?.priceType === "per_plate" && from.priceMin > 0) {
    const amount = Math.round((line.amount * v.priceMin) / from.priceMin);
    return { amount, quantity: line.quantity, how: `${m(from.priceMin)} → ${m(v.priceMin)} per plate applied to the planned ${m(line.amount)} (same plates and menu)` };
  }
  if (v.priceType === "per_plate") {
    const { plates, label } = platesFor(line, input);
    return { amount: v.priceMin * plates, quantity: plates, how: `${m(v.priceMin)} ${PRICE_TYPE_LABEL[v.priceType]} × ${label}` };
  }
  const units = v.priceType === "per_day" ? Math.max(1, line.quantity) : 1;
  return { amount: v.priceMin * units, quantity: units, how: `${PRICE_TYPE_LABEL[v.priceType]} ${m(v.priceMin)}${units > 1 ? ` × ${units} days` : ""}` };
}

export function hasEdits(e: PlanEdits): boolean {
  return Boolean(e.whatIf?.guests || e.whatIf?.budget || Object.keys(e.swaps).length || Object.keys(e.quotes).length);
}

export function applyEdits(base: PlanResult, edits: PlanEdits, today: string): EditedResult {
  const vendors = base.sourcing?.vendors ?? [];
  const products = base.sourcing?.products ?? [];
  const catalog = { vendors, products };
  const m = (n: number) => fmtMoney(n, base.input.currency);
  const changes: string[] = [];

  // 1. What-if on the inputs
  const g0 = base.input.guests;
  const g1 = edits.whatIf?.guests && edits.whatIf.guests > 0 ? Math.round(edits.whatIf.guests) : g0;
  const ratio = g1 / g0;
  const budget = edits.whatIf?.budget && edits.whatIf.budget > 0 ? Math.round(edits.whatIf.budget) : base.input.budget;
  const scale = (n: number) => Math.max(1, Math.round(n * ratio));
  const input: EventInput = {
    ...base.input,
    guests: g1,
    budget,
    functions: base.input.functions.map((f) => ({ ...f, guests: ratio === 1 ? f.guests : scale(f.guests) })),
    hamperCount: base.input.hamperCount && ratio !== 1 ? scale(base.input.hamperCount) : base.input.hamperCount,
  };
  if (g1 !== g0) changes.push(`Guests ${g0} → ${g1}: per-plate listings, per-guest items and hampers rescaled; other lines kept as planned.`);
  if (budget !== base.input.budget) changes.push(`Budget ${m(base.input.budget)} → ${m(budget)}.`);

  // 2. Budget lines: quote > swap > what-if scaling > as planned
  const pricing: Record<string, LinePricing> = {};
  const lines: BudgetLine[] = base.plan.budget.lines.map((l) => {
    const keepAdvanceShare = (amount: number) => (l.amount > 0 ? Math.round((l.advance / l.amount) * amount) : l.advance);
    const quote = edits.quotes[l.id];
    if (quote && quote.amount > 0) {
      pricing[l.id] = "quoted";
      if (quote.amount !== l.amount) changes.push(`"${l.item}": quoted ${m(quote.amount)} by ${quote.vendor || "vendor"} (was ${m(l.amount)}).`);
      // a quote supersedes the listing it came from, so validators judge the quoted amount on its own
      return { ...l, amount: quote.amount, advance: Math.min(keepAdvanceShare(quote.amount), quote.amount), sourceId: "", quantity: 1 };
    }
    const swapTo = edits.swaps[l.id] ? vendors.find((v) => v.id === edits.swaps[l.id]) : undefined;
    if (swapTo) {
      // what-if scaling applies to the planned line first, then the swap re-prices it
      const from = vendors.find((x) => x.id === l.sourceId);
      const scaled = ratio !== 1 && from?.priceType === "per_plate" ? { ...l, amount: Math.round(l.amount * ratio), quantity: scale(l.quantity) } : l;
      const p = listedAmount(swapTo, scaled, input, from);
      pricing[l.id] = "swapped";
      changes.push(`"${l.item}": swapped to ${swapTo.name}, ${p.how} = ${m(p.amount)} (was ${m(l.amount)}).`);
      return { ...l, amount: p.amount, quantity: p.quantity, advance: keepAdvanceShare(p.amount), sourceId: swapTo.id, basis: `Listed: ${swapTo.name}, ${p.how} (your swap)` };
    }
    const v = vendors.find((x) => x.id === l.sourceId);
    const p = products.find((x) => x.id === l.sourceId);
    pricing[l.id] = v ? (v.live ? "live" : "listed") : p ? "listed" : "estimate";
    if (ratio !== 1 && v?.priceType === "per_plate") {
      const amount = Math.round(l.amount * ratio);
      return { ...l, amount, quantity: scale(l.quantity), advance: keepAdvanceShare(amount) };
    }
    if (ratio !== 1 && p && (l.quantity === g0 || (base.input.hamperCount > 0 && l.quantity === base.input.hamperCount))) {
      const quantity = scale(l.quantity);
      return { ...l, quantity, amount: p.price * quantity, advance: keepAdvanceShare(p.price * quantity) };
    }
    return l;
  });

  const hampers = (base.plan.hampers ?? []).map((h) =>
    ratio !== 1 && (h.quantity === g0 || h.quantity === base.input.hamperCount) ? { ...h, quantity: scale(h.quantity) } : h,
  );
  const plan: EventPlan = { ...base.plan, budget: { ...base.plan.budget, lines }, hampers };

  // 3. Re-check everything in code, and compare with the original plan under the same "today"
  const tasks = base.taskPlan.tasks;
  const findings = runAllValidators(plan, input, tasks, today, catalog);
  const before = new Set(runAllValidators(base.plan, base.input, tasks, today, catalog).map((f) => `${f.code}|${f.message}`));
  const newFindings = findings.filter((f) => !before.has(`${f.code}|${f.message}`));
  const result: PlanResult = { ...base, input, plan, totals: budgetTotals(plan, budget) };

  return {
    result,
    findings,
    newFindings,
    blocking: findings.filter((f) => f.severity !== "minor").length,
    pricing,
    changes,
    active: hasEdits(edits),
  };
}

/** Money in the plan by how it was priced (for the dashboard). */
export function spendBySource(e: EditedResult): Record<"quoted" | "listed" | "estimate", number> {
  const out = { quoted: 0, listed: 0, estimate: 0 };
  for (const l of e.result.plan.budget.lines) {
    const p = e.pricing[l.id] ?? "estimate";
    out[p === "quoted" ? "quoted" : p === "estimate" ? "estimate" : "listed"] += l.amount;
  }
  return out;
}
