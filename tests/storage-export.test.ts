// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { toMarkdown } from "@/lib/exportMarkdown";
import { getPlan, listPlans, onPlansChange, removePlan, savePlan } from "@/lib/savedPlans";
import { EventPlanSchema, type PlanResult } from "@/lib/schemas";
import { budgetTotals } from "@/lib/validators";
import { exampleWedding } from "@/lib/planForm";
import { festInput, goodPlan, taskPlan } from "./fixtures";

const plan = EventPlanSchema.parse({
  ...goodPlan(),
  hampers: [{ id: "H1", taskId: "T2", name: "Return gift", recipients: "All guests", quantity: 500, unitCost: 100, contents: ["Sweets"], function: "", handover: "At the exit" }],
});
const result: PlanResult = {
  input: festInput, taskPlan, plan, status: "validated", statusReason: "All checks passed.", issues: [], rounds: [], compromises: [],
  totals: budgetTotals(plan, festInput.budget), llmCalls: 3, model: "mock", durationMs: 10,
};

describe("Markdown export", () => {
  it("includes every plan section, the verdict and the estimates disclaimer", () => {
    const md = toMarkdown(result);
    for (const h of ["## Budget", "## Schedule", "## Checklist", "## Hampers & giveaways", "## Risks", "## Assumptions", "## Audit trail"]) expect(md).toContain(h);
    expect(md).toContain("**Status:** Validated");
    expect(md).toContain("500 × ₹100");
    expect(md).toMatch(/AI estimates/);
  });
});

describe("saved plans (browser storage)", () => {
  it("saves, lists, opens and removes plans, notifying listeners", () => {
    let changes = 0;
    const off = onPlansChange(() => changes++);
    const id = savePlan({ title: "Fest", form: exampleWedding("2026-12-09"), result, events: [] });
    expect(listPlans()[0]).toMatchObject({ id, title: "Fest", status: "validated" });
    expect(getPlan(id)?.result.totals.total).toBe(result.totals.total);
    removePlan(id);
    expect(getPlan(id)).toBeUndefined();
    expect(changes).toBe(2);
    off();
  });
  it("keeps at most 8 plans, newest first", () => {
    for (let i = 0; i < 10; i++) savePlan({ title: `P${i}`, form: exampleWedding("2026-12-09"), result, events: [] });
    const titles = listPlans().map((p) => p.title);
    expect(titles).toHaveLength(8);
    expect(titles[0]).toBe("P9");
  });
});
