import { describe, expect, it } from "vitest";
import {
  affectedTasks,
  budgetTotals,
  checkBudgetLimit,
  checkChecklistDates,
  checkMonetaryValues,
  checkPerGuestSpend,
  checkRequiredSections,
  checkScheduleConflicts,
  checkScheduleTimes,
  checkTaskCoverage,
  runAllValidators,
  validateTaskGraph,
} from "@/lib/validators";
import { EventInputSchema, checkInputDates } from "@/lib/schemas";
import { TODAY, festInput, goodPlan, tasks } from "./fixtures";

const codes = (f: { code: string }[]) => f.map((x) => x.code);

describe("valid plan", () => {
  it("produces no critical/major findings", () => {
    const f = runAllValidators(goodPlan(), festInput, tasks, TODAY);
    expect(f.filter((x) => x.severity !== "minor")).toEqual([]);
  });
  it("computes totals", () => {
    expect(budgetTotals(goodPlan(), 200000)).toEqual({ allocated: 180000, contingency: 15000, total: 195000, remaining: 5000 });
  });
});

describe("budget", () => {
  it("flags overflow with exact evidence", () => {
    const p = goodPlan();
    p.budget.lines[1].amount = 120000;
    const f = checkBudgetLimit(p, festInput);
    expect(codes(f)).toContain("BUDGET_OVER_LIMIT");
    expect(f[0].severity).toBe("critical");
    expect(f[0].taskId).toBe("T2"); // biggest spender
    expect(f[0].evidence).toMatch(/over by/);
  });
  it("flags negative and NaN amounts", () => {
    const p = goodPlan();
    p.budget.lines[0].amount = -5;
    p.budget.lines[1].amount = Number.NaN;
    expect(codes(checkMonetaryValues(p)).filter((c) => c === "BUDGET_INVALID_AMOUNT")).toHaveLength(2);
  });
  it("flags duplicated budget lines", () => {
    const p = goodPlan();
    p.budget.lines.push({ ...p.budget.lines[2], id: "B9", item: "Prize  pool!" });
    expect(codes(runAllValidators(p, festInput, tasks, TODAY))).toContain("BUDGET_DUPLICATE_LINE");
  });
  it("flags missing contingency", () => {
    const p = goodPlan();
    p.budget.contingency = 0;
    expect(codes(checkBudgetLimit(p, festInput))).toContain("BUDGET_LOW_CONTINGENCY");
  });
  it("heuristic: extremely low per-guest budget", () => {
    const f = checkPerGuestSpend(goodPlan(), { ...festInput, budget: 5000, guests: 500 });
    expect(codes(f)).toContain("GUEST_BUDGET_EXTREMELY_LOW");
    expect(f.find((x) => x.code === "GUEST_BUDGET_EXTREMELY_LOW")!.kind).toBe("heuristic");
  });
});

describe("schedule", () => {
  it("flags end before start", () => {
    const p = goodPlan();
    p.schedule[0].end = "08:30";
    expect(codes(checkScheduleTimes(p, festInput))).toContain("SCHEDULE_END_BEFORE_START");
  });
  it("flags overlapping exclusive activities only", () => {
    const p = goodPlan();
    expect(checkScheduleConflicts(p)).toEqual([]); // hackathon & workshop overlap but are parallel tracks
    p.schedule[3].start = "09:30";
    const f = checkScheduleConflicts(p);
    expect(codes(f)).toEqual(["SCHEDULE_CONFLICT"]);
    expect(f[0].message).toMatch(/30 min/);
  });
  it("ignores overlaps on different days", () => {
    const p = goodPlan();
    p.schedule[3] = { ...p.schedule[0], id: "S9", day: 2 };
    expect(checkScheduleConflicts(p)).toEqual([]);
  });
  it("flags activities beyond event duration", () => {
    const p = goodPlan();
    p.schedule[0].day = 3;
    expect(codes(checkScheduleTimes(p, festInput))).toContain("SCHEDULE_OUTSIDE_EVENT_DAYS");
  });
});

describe("checklist", () => {
  it("flags past and post-event deadlines", () => {
    const p = goodPlan();
    p.checklist[0].dueDate = "2026-11-01";
    p.checklist[1].dueDate = "2027-02-01";
    expect(codes(checkChecklistDates(p, festInput, TODAY))).toEqual(["CHECKLIST_DUE_IN_PAST", "CHECKLIST_DUE_AFTER_EVENT"]);
  });
  it("treats post-event wrap-up tasks as minor", () => {
    const p = goodPlan();
    p.checklist[1] = { ...p.checklist[1], item: "Send thank-you notes", dueDate: "2027-01-25" };
    expect(checkChecklistDates(p, festInput, TODAY)[0].severity).toBe("minor");
  });
});

describe("structure", () => {
  it("flags missing sections", () => {
    const p = goodPlan();
    p.checklist = [];
    expect(codes(checkRequiredSections(p))).toContain("MISSING_SECTION");
  });
  it("flags tasks without output", () => {
    const p = goodPlan();
    p.checklist = p.checklist.filter((c) => c.taskId !== "T4");
    expect(checkTaskCoverage(p, tasks).map((f) => f.taskId)).toContain("T4");
  });
});

describe("coverage of budget/risk tasks", () => {
  it("budget-category task is covered by the budget section without its own lines", () => {
    const p = goodPlan();
    p.budget.lines = p.budget.lines.map((l) => ({ ...l, taskId: "T1" })); // nothing tagged T2 (the budget task)
    expect(checkTaskCoverage(p, tasks).map((f) => f.taskId)).not.toContain("T2");
  });
});

describe("task graph", () => {
  it("accepts a valid DAG", () => expect(validateTaskGraph(tasks)).toEqual([]));
  it("detects unknown deps and cycles", () => {
    const bad = [
      { ...tasks[0], dependsOn: ["T2"] },
      { ...tasks[1], dependsOn: ["T1", "T9"] },
    ];
    const e = validateTaskGraph(bad);
    expect(e.some((x) => x.includes("unknown task T9"))).toBe(true);
    expect(e.some((x) => x.includes("cycle"))).toBe(true);
  });
  it("propagates revisions to dependent tasks", () => {
    expect(affectedTasks(["T2"], tasks)).toEqual(["T2", "T4"]);
    expect(affectedTasks(["T1"], tasks)).toEqual(["T1", "T2", "T3", "T4"]);
    expect(affectedTasks(["", "TX"], tasks)).toEqual([]);
  });
});

describe("input validation", () => {
  it("rejects bad values", () => {
    const r = EventInputSchema.safeParse({ eventType: "x", eventDate: "20-1-2027", budget: -1, guests: 2.5 });
    expect(r.success).toBe(false);
    expect(r.error!.issues.length).toBeGreaterThanOrEqual(4);
  });
  it("rejects past dates and inverted hours", () => {
    const parsed = EventInputSchema.parse({ eventType: "Birthday", eventDate: "2026-01-01", budget: 1000, guests: 10, startTime: "18:00", endTime: "10:00" });
    const e = checkInputDates(parsed, TODAY);
    expect(e).toContain("Event date is in the past.");
    expect(e).toContain("Daily end time must be after start time.");
  });
});
