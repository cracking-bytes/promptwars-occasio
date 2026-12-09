/** Structural rules: required sections, unique ids, every task produced output. */
import type { EventPlan, Task, ValidationFinding } from "../schemas";

export function checkRequiredSections(plan: EventPlan): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const req: [keyof EventPlan | "budget.lines", number][] = [
    ["schedule", plan.schedule.length],
    ["budget.lines", plan.budget.lines.length],
    ["checklist", plan.checklist.length],
  ];
  for (const [name, n] of req) {
    if (n === 0)
      out.push({
        code: "MISSING_SECTION",
        severity: "critical",
        taskId: "",
        message: `The plan has no ${name === "budget.lines" ? "budget items" : name} entries.`,
        evidence: `${name}.length = 0`,
        suggestedFix: `Generate the ${name} section.`,
        kind: "rule",
      });
  }
  const ids = new Set<string>();
  for (const it of [...plan.schedule, ...plan.budget.lines, ...plan.checklist, ...plan.risks, ...(plan.hampers ?? [])]) {
    if (ids.has(it.id)) {
      out.push({
        code: "DUPLICATE_ID",
        severity: "minor",
        taskId: it.taskId,
        message: `Item id "${it.id}" is used more than once.`,
        evidence: `duplicate id ${it.id}`,
        suggestedFix: "Give each item a unique id.",
        kind: "rule",
      });
    }
    ids.add(it.id);
  }
  return out;
}

/** Every Mastermind task should be reflected by at least one plan item; every item should map to a real task. */
export function checkTaskCoverage(plan: EventPlan, tasks: Task[]): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const known = new Set(tasks.map((t) => t.id));
  const used = new Set<string>();
  for (const it of [...plan.schedule, ...plan.budget.lines, ...plan.checklist, ...plan.risks, ...(plan.hampers ?? [])]) used.add(it.taskId);
  for (const t of tasks) {
    // A budget-allocation task is fulfilled by the budget section itself; a risk task by the risk register.
    if (t.category === "budget" && plan.budget.lines.length > 0) continue;
    if (t.category === "risk" && plan.risks.length > 0) continue;
    if (!used.has(t.id)) {
      out.push({
        code: "TASK_NOT_COVERED",
        severity: "major",
        taskId: t.id,
        message: `Task ${t.id} "${t.title}" has no output in the plan.`,
        evidence: `no schedule, budget, checklist or risk item has taskId ${t.id}`,
        suggestedFix: `Produce the deliverables for ${t.id}: ${t.deliverables.join("; ")}.`,
        kind: "rule",
      });
    }
  }
  const unknown = [...used].filter((id) => id && !known.has(id));
  if (unknown.length) {
    out.push({
      code: "UNKNOWN_TASK_REF",
      severity: "minor",
      taskId: "",
      message: "Some plan items reference tasks that were never assigned.",
      evidence: `unknown taskIds: ${unknown.join(", ")}`,
      suggestedFix: "Tag every item with one of the assigned task ids.",
      kind: "rule",
    });
  }
  return out;
}
