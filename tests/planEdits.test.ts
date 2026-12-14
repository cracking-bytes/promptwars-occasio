import { describe, expect, it } from "vitest";
import { NO_EDITS, applyEdits, hasEdits, spendBySource, swapOptions, vendorCategoryOf } from "@/lib/planEdits";
import type { PlanResult } from "@/lib/schemas";
import { budgetTotals } from "@/lib/validators";
import { TODAY, festInput, goodPlan, taskPlan } from "./fixtures";
import { testCatalog } from "./catalogFixtures";

/** A finished plan for 500 guests: B2 cites caterer A at ₹650/plate (₹3,25,000 is not what fixtures use, so set it). */
function base(): PlanResult {
  const plan = goodPlan();
  plan.budget.lines[1] = { ...plan.budget.lines[1], amount: 90_000, sourceId: "", quantity: 1 }; // estimate
  plan.budget.lines[0] = { ...plan.budget.lines[0], sourceId: "v_pune_hall_big", quantity: 1, amount: 120_000 };
  const input = { ...festInput, budget: 300_000 };
  return {
    input,
    taskPlan,
    plan,
    status: "validated",
    statusReason: "ok",
    issues: [],
    rounds: [],
    compromises: [],
    totals: budgetTotals(plan, input.budget),
    llmCalls: 3,
    model: "test",
    durationMs: 1,
    sourcing: { city: "Pune", vendors: testCatalog.vendors.filter((v) => v.city === "Pune"), products: testCatalog.products, suggestedHamper: null, corrections: [] },
  };
}

describe("planEdits", () => {
  it("no edits → same numbers, nothing active", () => {
    const e = applyEdits(base(), NO_EDITS, TODAY);
    expect(e.active).toBe(false);
    expect(e.result.totals).toEqual(base().totals);
    expect(e.pricing).toMatchObject({ B1: "listed", B2: "estimate", B3: "estimate" });
    expect(e.newFindings).toEqual([]);
  });

  it("knows which vendor a line is for and offers same-category listings, cheapest first", () => {
    const r = base();
    const vendors = r.sourcing!.vendors;
    expect(vendorCategoryOf(r.plan.budget.lines[1], vendors)).toBe("caterer"); // "Food · Lunch & snacks"
    expect(vendorCategoryOf(r.plan.budget.lines[2], vendors)).toBeNull(); // prizes
    expect(vendorCategoryOf({ ...r.plan.budget.lines[2], category: "Venue", item: "Outstation Guest Hotel Block" }, vendors)).toBeNull(); // a stay, not a venue
    expect(swapOptions(r.plan.budget.lines[1], vendors).map((v) => v.id)).toEqual(["v_pune_cater_b", "v_pune_cater_a"]);
    expect(swapOptions(r.plan.budget.lines[0], vendors).map((v) => v.id)).not.toContain("v_pune_hall_big");
  });

  it("vendor swap prices the line from the listing in code (per plate × guests)", () => {
    const e = applyEdits(base(), { ...NO_EDITS, swaps: { B2: "v_pune_cater_b" } }, TODAY);
    const b2 = e.result.plan.budget.lines[1];
    expect(b2.amount).toBe(450 * 500);
    expect(b2.sourceId).toBe("v_pune_cater_b");
    expect(e.pricing.B2).toBe("swapped");
    expect(e.changes[0]).toMatch(/swapped to v_pune_cater_b/);
    expect(e.result.totals.allocated).toBe(120_000 + 225_000 + 30_000);
  });

  it("swapping one per-plate listing for another keeps the planned plates and menu (price ratio)", () => {
    const r = base();
    r.plan.budget.lines[1] = { ...r.plan.budget.lines[1], sourceId: "v_pune_cater_a", amount: 650_000, quantity: 1 }; // e.g. two meals for 500 at ₹650
    const e = applyEdits(r, { ...NO_EDITS, swaps: { B2: "v_pune_cater_b" } }, TODAY);
    expect(e.result.plan.budget.lines[1].amount).toBe(450_000); // 650,000 × 450 / 650
    expect(e.changes[0]).toMatch(/same plates and menu/);
  });

  it("an estimate line for a multi-function event is priced per guest per function", () => {
    const r = base();
    r.input = { ...r.input, functions: [{ name: "Sangeet", day: 1, guests: 200 }, { name: "Wedding", day: 2, guests: 500 }] };
    const e = applyEdits(r, { ...NO_EDITS, swaps: { B2: "v_pune_cater_b" } }, TODAY);
    expect(e.result.plan.budget.lines[1].amount).toBe(450 * 700);
    expect(e.changes[0]).toMatch(/700 plates across 2 functions/);
  });

  it("a swap that blows the budget is caught by the same code checks", () => {
    const e = applyEdits(base(), { ...NO_EDITS, swaps: { B2: "v_pune_cater_a" } }, TODAY); // 650 × 500 = 3,25,000
    expect(e.newFindings.map((f) => f.code)).toContain("BUDGET_OVER_LIMIT");
    expect(e.blocking).toBeGreaterThan(0);
  });

  it("a quote overrides the listing and is not flagged for being below the published minimum", () => {
    const e = applyEdits(base(), { ...NO_EDITS, quotes: { B1: { amount: 100_000, vendor: "Big Hall", date: "2026-12-15" } } }, TODAY);
    expect(e.result.plan.budget.lines[0].amount).toBe(100_000);
    expect(e.pricing.B1).toBe("quoted");
    expect(e.findings.map((f) => f.code)).not.toContain("CATALOG_PRICE_MISMATCH");
    expect(spendBySource(e)).toEqual({ quoted: 100_000, listed: 0, estimate: 120_000 });
  });

  it("what-if guests rescales per-plate listings and hampers, keeps fixed costs, and re-checks capacity", () => {
    const r = base();
    r.plan.budget.lines[1] = { ...r.plan.budget.lines[1], sourceId: "v_pune_cater_b", quantity: 500, amount: 225_000 };
    r.plan.hampers = [{ id: "H1", taskId: "T2", name: "Box", recipients: "All", quantity: 500, unitCost: 350, contents: [], function: "", handover: "", items: [] }];
    const e = applyEdits(r, { ...NO_EDITS, whatIf: { guests: 1000 } }, TODAY);
    expect(e.result.input.guests).toBe(1000);
    expect(e.result.plan.budget.lines[1].amount).toBe(450_000); // per plate × 2
    expect(e.result.plan.budget.lines[0].amount).toBe(120_000); // venue package unchanged
    expect(e.result.plan.hampers![0].quantity).toBe(1000);
    expect(e.newFindings.map((f) => f.code)).toContain("VENDOR_CAPACITY"); // the 800-seat hall no longer fits
  });

  it("what-if budget changes only the budget, and code re-checks the limit", () => {
    const e = applyEdits(base(), { ...NO_EDITS, whatIf: { budget: 150_000 } }, TODAY);
    expect(e.result.input.budget).toBe(150_000);
    expect(e.result.totals.remaining).toBe(150_000 - base().totals.total);
    expect(e.newFindings.map((f) => f.code)).toContain("BUDGET_OVER_LIMIT");
    expect(hasEdits({ ...NO_EDITS, whatIf: { budget: 150_000 } })).toBe(true);
  });

  it("never mutates the original plan", () => {
    const r = base();
    const snapshot = JSON.stringify(r);
    applyEdits(r, { whatIf: { guests: 50, budget: 10 }, swaps: { B2: "v_pune_cater_b" }, quotes: { B1: { amount: 1, vendor: "x", date: TODAY } } }, TODAY);
    expect(JSON.stringify(r)).toBe(snapshot);
  });
});
