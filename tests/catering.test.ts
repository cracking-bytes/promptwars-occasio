import { describe, expect, it } from "vitest";
import { checkDoubleCatering, runAllValidators } from "@/lib/validators";
import { EventPlanSchema, type EventPlan } from "@/lib/schemas";
import { VendorSchema } from "@/lib/catalog/schema";
import type { Catalog } from "@/lib/catalog";
import { TODAY, festInput, goodPlan, tasks } from "./fixtures";
import { testCatalog } from "./catalogFixtures";

/** A banquet listed per plate (food included), as every venue in the real catalog is. */
const banquet = VendorSchema.parse({
  id: "v_jaipur_banquet",
  name: "Raj Banquet",
  city: "Jaipur",
  category: "venue",
  priceType: "per_plate",
  priceMin: 800,
  capacity: 300,
  url: "https://example.com/banquet",
  source: "test",
  checkedOn: "2026-12-14",
});
const catalog: Catalog = { ...testCatalog, vendors: [...testCatalog.vendors, banquet] };

const input = { ...festInput, guests: 100, budget: 1_000_000 };

function plan(lines: { id: string; taskId?: string; category: string; item: string; amount: number; basis?: string; function?: string; sourceId?: string; quantity?: number }[]): EventPlan {
  const p = goodPlan();
  return EventPlanSchema.parse({ ...p, budget: { lines: lines.map((l) => ({ taskId: "T1", basis: "", ...l })), contingency: 50_000 } });
}
const codes = (p: EventPlan) => checkDoubleCatering(p, input, catalog).map((f) => f.code);

describe("CATERING_DOUBLE_COUNTED", () => {
  it("flags external catering next to a venue listed per plate, under the catering line's task", () => {
    const p = plan([
      { id: "B1", taskId: "T1", category: "Venue", item: "Raj Banquet package", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100 },
      { id: "B2", taskId: "T2", category: "Food", item: "External catering", amount: 60_000, basis: "₹600/plate × 100" },
    ]);
    const f = checkDoubleCatering(p, input, catalog);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ code: "CATERING_DOUBLE_COUNTED", severity: "major", taskId: "T2", kind: "rule" });
    expect(f[0].evidence).toMatch(/Raj Banquet is listed per plate/);
    expect(f[0].suggestedFix).toMatch(/rental-only estimate/);
  });

  it("flags a venue line that says food is included, even without a listing", () => {
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Banquet hall package incl. veg buffet", amount: 250_000 },
          { id: "B2", taskId: "T2", category: "Catering", item: "Wedding dinner catering", amount: 150_000 },
        ]),
      ),
    ).toEqual(["CATERING_DOUBLE_COUNTED"]);
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Marriage garden & catering package", amount: 250_000 },
          { id: "B2", taskId: "T2", category: "Food", item: "Buffet dinner", amount: 90_000 },
        ]),
      ),
    ).toEqual(["CATERING_DOUBLE_COUNTED"]);
  });

  it("flags two food-inclusive venue lines for the same guests (the same banquet budgeted twice)", () => {
    const f = checkDoubleCatering(
      plan([
        { id: "B1", taskId: "T1", category: "Venue", item: "Raj Banquet (includes catering)", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100 },
        { id: "B2", taskId: "T2", category: "Venue & food", item: "Banquet hall incl. veg menu", amount: 80_000 },
      ]),
      input,
      catalog,
    );
    expect(f.map((x) => [x.code, x.taskId])).toEqual([["CATERING_DOUBLE_COUNTED", "T2"]]);
    // one per function is fine
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Raj Banquet (Sangeet)", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100, function: "Sangeet" },
          { id: "B2", category: "Venue", item: "Lawn incl. buffet (Wedding)", amount: 90_000, function: "Wedding" },
        ]),
      ),
    ).toEqual([]);
  });

  it("does not flag catering for a different function than the food-inclusive venue", () => {
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Raj Banquet (Sangeet)", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100, function: "Sangeet" },
          { id: "B2", taskId: "T2", category: "Food", item: "Mehendi lunch catering", amount: 40_000, function: "Mehendi" },
        ]),
      ),
    ).toEqual([]);
  });

  it("does not flag extras the venue doesn't serve", () => {
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Raj Banquet package", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100 },
          { id: "B2", category: "Food", item: "Wedding cake", amount: 8_000 },
          { id: "B3", category: "Food", item: "Live chaat counter", amount: 15_000 },
          { id: "B4", category: "Food", item: "Bar & beverages", amount: 30_000 },
          { id: "B5", category: "Food", item: "Staff and vendor meals", amount: 6_000 },
        ]),
      ),
    ).toEqual([]);
  });

  it("does not flag a rental-only venue, a guest hotel block, or a plain auditorium", () => {
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Lawn rental only, excluding catering", amount: 90_000, basis: "per plate pricing not taken" },
          { id: "B2", category: "Accommodation", item: "Hotel block with breakfast for outstation guests", amount: 120_000 },
          { id: "B3", taskId: "T2", category: "Catering", item: "Dinner buffet", amount: 70_000 },
        ]),
      ),
    ).toEqual([]);
    expect(
      codes(
        plan([
          { id: "B1", category: "Venue", item: "Venue and decor for the dinner", amount: 90_000 },
          { id: "B2", category: "Venue", item: "Hall & AV for lunch talks", amount: 40_000 },
          { id: "B3", taskId: "T2", category: "Catering", item: "Dinner buffet", amount: 70_000 },
        ]),
      ),
    ).toEqual([]);
    expect(runAllValidators(goodPlan(), festInput, tasks, TODAY, catalog).map((f) => f.code)).not.toContain("CATERING_DOUBLE_COUNTED");
  });

  it("is part of the full code check run", () => {
    const p = plan([
      { id: "B1", category: "Venue", item: "Raj Banquet package", amount: 80_000, sourceId: "v_jaipur_banquet", quantity: 100 },
      { id: "B2", taskId: "T2", category: "Catering", item: "Caterer for the reception", amount: 60_000 },
    ]);
    expect(runAllValidators(p, input, tasks, TODAY, catalog).map((f) => f.code)).toContain("CATERING_DOUBLE_COUNTED");
  });
});
