/**
 * Deterministic validation engine.
 *
 * Every function here is pure and typed. These checks are OBJECTIVE: arithmetic,
 * time ordering, date ordering, structural coverage. Anything subjective
 * (practicality, completeness of a checklist) is left to the Devil's Advocate
 * agent and labelled as an AI judgement in the UI.
 *
 * `kind: "heuristic"` marks measurable proxies (e.g. per-guest spend floor) that
 * signal a likely problem but do not prove one.
 */
import {
  type EventInput,
  type EventPlan,
  type Task,
  type ValidationFinding,
  addDays,
  toMinutes,
} from "../schemas";
import { guessProfile } from "../profiles";
import { runProfileValidators } from "./profile";

const EPS = 0.5; // currency rounding tolerance

export function fmtMoney(n: number, currency = "INR"): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  } catch {
    return `${currency} ${Math.round(n)}`;
  }
}

export function budgetTotals(plan: EventPlan, budget: number) {
  const allocated = plan.budget.lines.reduce((s, l) => s + (Number.isFinite(l.amount) ? l.amount : 0), 0);
  const contingency = Number.isFinite(plan.budget.contingency) ? plan.budget.contingency : 0;
  const total = allocated + contingency;
  return { allocated, contingency, total, remaining: budget - total };
}

/* ---------------- budget ---------------- */

export function checkMonetaryValues(plan: EventPlan): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  for (const l of plan.budget.lines) {
    if (!Number.isFinite(l.amount) || l.amount < 0) {
      out.push({
        code: "BUDGET_INVALID_AMOUNT",
        severity: "critical",
        taskId: l.taskId,
        message: `Budget line "${l.item}" has an invalid amount.`,
        evidence: `amount = ${l.amount}`,
        suggestedFix: "Use a non-negative, finite estimated cost.",
        kind: "rule",
      });
    } else if (l.amount === 0) {
      out.push({
        code: "BUDGET_ZERO_LINE",
        severity: "minor",
        taskId: l.taskId,
        message: `Budget line "${l.item}" is allocated 0.`,
        evidence: "amount = 0",
        suggestedFix: "Remove the line or give it a realistic estimate (state if it is sponsored/free).",
        kind: "rule",
      });
    }
  }
  if (!Number.isFinite(plan.budget.contingency) || plan.budget.contingency < 0) {
    out.push({
      code: "BUDGET_INVALID_CONTINGENCY",
      severity: "critical",
      taskId: "",
      message: "Contingency reserve is invalid.",
      evidence: `contingency = ${plan.budget.contingency}`,
      suggestedFix: "Set a non-negative contingency reserve.",
      kind: "rule",
    });
  }
  return out;
}

/** Same item budgeted twice (normalised name) — usually a revision that duplicated a kept line. */
export function checkDuplicateLines(plan: EventPlan): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const seen = new Map<string, string>();
  for (const l of plan.budget.lines) {
    const key = l.item.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!key) continue;
    const prev = seen.get(key);
    if (prev) {
      out.push({
        code: "BUDGET_DUPLICATE_LINE",
        severity: "major",
        taskId: l.taskId,
        message: `"${l.item}" is budgeted twice.`,
        evidence: `lines ${prev} and ${l.id} have the same item`,
        suggestedFix: "Remove the duplicate line or merge the two amounts into one.",
        kind: "rule",
      });
    } else seen.set(key, l.id);
  }
  return out;
}

export function checkBudgetLimit(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const { allocated, contingency, total } = budgetTotals(plan, input.budget);
  const cur = input.currency;
  if (total > input.budget + EPS) {
    out.push({
      code: "BUDGET_OVER_LIMIT",
      severity: "critical",
      taskId: largestBudgetTask(plan),
      message: `Plan costs ${fmtMoney(total, cur)} but the budget is ${fmtMoney(input.budget, cur)}.`,
      evidence: `allocated ${fmtMoney(allocated, cur)} + contingency ${fmtMoney(contingency, cur)} = ${fmtMoney(total, cur)} (over by ${fmtMoney(total - input.budget, cur)})`,
      suggestedFix: `Cut or downgrade line items by at least ${fmtMoney(total - input.budget, cur)}.`,
      kind: "rule",
    });
  }
  const minReserve = input.budget * 0.05;
  if (contingency + EPS < minReserve) {
    out.push({
      code: "BUDGET_LOW_CONTINGENCY",
      severity: "major",
      taskId: "",
      message: "Contingency reserve is below 5% of the budget.",
      evidence: `contingency ${fmtMoney(contingency, cur)} < 5% (${fmtMoney(minReserve, cur)})`,
      suggestedFix: "Reserve 5–10% of the budget for unexpected costs.",
      kind: "rule",
    });
  }
  if (total + EPS < input.budget * 0.6) {
    out.push({
      code: "BUDGET_UNDERUSED",
      severity: "minor",
      taskId: "",
      message: "Less than 60% of the budget is planned.",
      evidence: `planned ${fmtMoney(total, cur)} of ${fmtMoney(input.budget, cur)}`,
      suggestedFix: "Check for missing cost categories, or state that the surplus is intentional.",
      kind: "heuristic",
    });
  }
  return out;
}

function largestBudgetTask(plan: EventPlan): string {
  const byTask = new Map<string, number>();
  for (const l of plan.budget.lines) byTask.set(l.taskId, (byTask.get(l.taskId) ?? 0) + l.amount);
  let best = "";
  let max = -Infinity;
  for (const [k, v] of byTask) if (v > max) [best, max] = [k, v];
  return best;
}

/** Measurable proxy: food/catering spend per guest. Heuristic — flags, does not prove. */
export function checkPerGuestSpend(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const foodLines = plan.budget.lines.filter((l) =>
    /food|cater|meal|snack|lunch|dinner|refresh|beverage|cake/i.test(l.category + " " + l.item),
  );
  const perGuestTotal = input.budget / input.guests;
  const floors: Record<string, number> = { INR: 30, USD: 1, EUR: 1, GBP: 1 };
  const floor = floors[input.currency] ?? 1;
  if (perGuestTotal < floor) {
    out.push({
      code: "GUEST_BUDGET_EXTREMELY_LOW",
      // input-level heuristic: replanning cannot change it, so it marks a compromise rather than blocking
      severity: "minor",
      taskId: "",
      message: `Total budget is only ${fmtMoney(perGuestTotal, input.currency)} per guest.`,
      evidence: `${fmtMoney(input.budget, input.currency)} ÷ ${input.guests} guests`,
      suggestedFix: "Reduce guest count, seek sponsorship, or plan a minimal no-catering format.",
      kind: "heuristic",
    });
  }
  if (foodLines.length > 0) {
    const food = foodLines.reduce((s, l) => s + l.amount, 0);
    const perHead = food / input.guests;
    if (perHead < floor) {
      out.push({
        code: "GUEST_FOOD_PER_HEAD_LOW",
        severity: "minor",
        taskId: foodLines[0].taskId,
        message: `Food budget works out to ${fmtMoney(perHead, input.currency)} per guest.`,
        evidence: `${fmtMoney(food, input.currency)} across ${input.guests} guests`,
        suggestedFix: "Confirm this covers what you plan to serve, or reduce the menu scope.",
        kind: "heuristic",
      });
    }
  }
  return out;
}

/* ---------------- schedule ---------------- */

export function checkScheduleTimes(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const dayStart = toMinutes(input.startTime);
  const dayEnd = toMinutes(input.endTime);
  for (const s of plan.schedule) {
    const a = toMinutes(s.start);
    const b = toMinutes(s.end);
    if (b <= a) {
      out.push({
        code: "SCHEDULE_END_BEFORE_START",
        severity: "critical",
        taskId: s.taskId,
        message: `"${s.title}" ends before it starts.`,
        evidence: `day ${s.day}: ${s.start} → ${s.end}`,
        suggestedFix: "Give the activity an end time after its start time.",
        kind: "rule",
      });
    }
    if (s.day > input.durationDays) {
      out.push({
        code: "SCHEDULE_OUTSIDE_EVENT_DAYS",
        severity: "major",
        taskId: s.taskId,
        message: `"${s.title}" is on day ${s.day} but the event lasts ${input.durationDays} day(s).`,
        evidence: `day ${s.day} > ${input.durationDays}`,
        suggestedFix: "Move the activity into the event's days.",
        kind: "rule",
      });
    }
    // allow 2h of setup before and 1h of teardown after the guest-facing window
    if (a < dayStart - 120 || b > dayEnd + 60) {
      out.push({
        code: "SCHEDULE_OUTSIDE_HOURS",
        severity: "minor",
        taskId: s.taskId,
        message: `"${s.title}" falls outside the event hours (${input.startTime}–${input.endTime}).`,
        evidence: `day ${s.day}: ${s.start} → ${s.end}`,
        suggestedFix: "Fit the activity within event hours, allowing for setup and teardown.",
        kind: "rule",
      });
    }
  }
  return out;
}

/** Two activities both marked `exclusive` (they need the same audience/space) must not overlap. */
export function checkScheduleConflicts(plan: EventPlan): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const ex = plan.schedule.filter((s) => s.exclusive);
  for (let i = 0; i < ex.length; i++) {
    for (let j = i + 1; j < ex.length; j++) {
      const x = ex[i];
      const y = ex[j];
      if (x.day !== y.day) continue;
      const overlap = Math.min(toMinutes(x.end), toMinutes(y.end)) - Math.max(toMinutes(x.start), toMinutes(y.start));
      if (overlap > 0) {
        out.push({
          code: "SCHEDULE_CONFLICT",
          severity: "major",
          taskId: y.taskId || x.taskId,
          message: `"${x.title}" and "${y.title}" overlap by ${overlap} min.`,
          evidence: `day ${x.day}: ${x.start}–${x.end} vs ${y.start}–${y.end}, both need the full audience`,
          suggestedFix: "Shift one activity so they run one after the other.",
          kind: "rule",
        });
      }
    }
  }
  return out;
}

/* ---------------- checklist ---------------- */

export function checkChecklistDates(plan: EventPlan, input: EventInput, today: string): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const lastDay = addDays(input.eventDate, input.durationDays - 1);
  for (const c of plan.checklist) {
    if (Number.isNaN(Date.parse(c.dueDate + "T00:00:00Z"))) {
      out.push({
        code: "CHECKLIST_INVALID_DATE",
        severity: "major",
        taskId: c.taskId,
        message: `"${c.item}" has an invalid due date.`,
        evidence: `dueDate = ${c.dueDate}`,
        suggestedFix: "Use a real YYYY-MM-DD date.",
        kind: "rule",
      });
      continue;
    }
    if (c.dueDate < today) {
      out.push({
        code: "CHECKLIST_DUE_IN_PAST",
        severity: "major",
        taskId: c.taskId,
        message: `"${c.item}" is due ${c.dueDate}, which has already passed.`,
        evidence: `${c.dueDate} < today (${today})`,
        suggestedFix: `Set a due date between ${today} and ${input.eventDate}.`,
        kind: "rule",
      });
    } else if (c.dueDate > lastDay) {
      out.push({
        code: "CHECKLIST_DUE_AFTER_EVENT",
        severity: /thank|feedback|settle|return|review|clean|post/i.test(c.item) ? "minor" : "major",
        taskId: c.taskId,
        message: `"${c.item}" is due after the event ends.`,
        evidence: `${c.dueDate} > last event day (${lastDay})`,
        suggestedFix: "Preparation tasks must finish before the event; only wrap-up tasks may come after.",
        kind: "rule",
      });
    }
  }
  return out;
}

/* ---------------- structure / coverage ---------------- */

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

/** Validate Mastermind's task graph: unique ids, known dependencies, no cycles. */
export function validateTaskGraph(tasks: Task[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) errors.push(`Duplicate task id ${t.id}`);
    ids.add(t.id);
  }
  for (const t of tasks)
    for (const d of t.dependsOn) if (!ids.has(d)) errors.push(`Task ${t.id} depends on unknown task ${d}`);
  // cycle detection (DFS)
  const state = new Map<string, 0 | 1 | 2>();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const visit = (id: string): boolean => {
    const s = state.get(id) ?? 0;
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(id, 1);
    for (const d of byId.get(id)?.dependsOn ?? []) if (byId.has(d) && visit(d)) return true;
    state.set(id, 2);
    return false;
  };
  for (const t of tasks) if (visit(t.id)) {
    errors.push(`Dependency cycle involving ${t.id}`);
    break;
  }
  return errors;
}

/** Flagged tasks plus everything that (transitively) depends on them. */
export function affectedTasks(flagged: string[], tasks: Task[]): string[] {
  const dependents = new Map<string, string[]>();
  for (const t of tasks) for (const d of t.dependsOn) dependents.set(d, [...(dependents.get(d) ?? []), t.id]);
  const known = new Set(tasks.map((t) => t.id));
  const out = new Set<string>();
  const stack = flagged.filter((f) => known.has(f));
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const dep of dependents.get(id) ?? []) stack.push(dep);
  }
  // keep Mastermind order
  return tasks.map((t) => t.id).filter((id) => out.has(id));
}

/* ---------------- run all ---------------- */

export function runAllValidators(
  plan: EventPlan,
  input: EventInput,
  tasks: Task[],
  today: string,
): ValidationFinding[] {
  return [
    ...checkRequiredSections(plan),
    ...checkMonetaryValues(plan),
    ...checkDuplicateLines(plan),
    ...checkBudgetLimit(plan, input),
    ...checkPerGuestSpend(plan, input),
    ...checkScheduleTimes(plan, input),
    ...checkScheduleConflicts(plan),
    ...checkChecklistDates(plan, input, today),
    ...checkTaskCoverage(plan, tasks),
    ...runProfileValidators(plan, input, input.category ?? guessProfile(input.eventType)),
  ];
}

export const VALIDATOR_CATALOG: { code: string; what: string; kind: "rule" | "heuristic" }[] = [
  { code: "MISSING_SECTION", what: "Schedule, budget and checklist each have entries", kind: "rule" },
  { code: "BUDGET_INVALID_AMOUNT", what: "Every cost is finite and non-negative", kind: "rule" },
  { code: "BUDGET_OVER_LIMIT", what: "Line items + contingency ≤ your budget", kind: "rule" },
  { code: "BUDGET_DUPLICATE_LINE", what: "No item is budgeted twice", kind: "rule" },
  { code: "BUDGET_LOW_CONTINGENCY", what: "Contingency reserve ≥ 5% of budget", kind: "rule" },
  { code: "GUEST_*", what: "Per-guest spend above a minimum floor", kind: "heuristic" },
  { code: "SCHEDULE_END_BEFORE_START", what: "Every activity ends after it starts", kind: "rule" },
  { code: "SCHEDULE_CONFLICT", what: "No two full-audience activities overlap", kind: "rule" },
  { code: "SCHEDULE_OUTSIDE_*", what: "Activities fall within event days and hours", kind: "rule" },
  { code: "CHECKLIST_DUE_*", what: "Deadlines are between today and the event", kind: "rule" },
  { code: "TASK_NOT_COVERED", what: "Every assigned task produced output", kind: "rule" },
  { code: "FUNCTION_*", what: "Each function is scheduled on its day and within its own budget", kind: "rule" },
  { code: "VENUE_DOUBLE_BOOKED", what: "No space is used by two functions at once", kind: "rule" },
  { code: "ADVANCE_INVALID", what: "Vendor advances are between 0 and the line cost", kind: "rule" },
  { code: "HAMPERS_*", what: "Hampers meet the requested count and their cost is in the budget", kind: "rule" },
  { code: "PROHIBITED_ITEM", what: "No dowry items (illegal in India) in wedding plans", kind: "rule" },
];
