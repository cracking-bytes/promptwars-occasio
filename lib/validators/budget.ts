/** Budget rules: valid amounts, no duplicates, within the limit, enough contingency, per-guest heuristics. */
import type { EventInput, EventPlan, ValidationFinding } from "../schemas";
import { MIN_CONTINGENCY_RATIO, MONEY_TOLERANCE, UNDERUSED_BUDGET_RATIO } from "../config";
import { budgetTotals, fmtMoney } from "./money";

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
  if (total > input.budget + MONEY_TOLERANCE) {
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
  const minReserve = input.budget * MIN_CONTINGENCY_RATIO;
  if (contingency + MONEY_TOLERANCE < minReserve) {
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
  if (total + MONEY_TOLERANCE < input.budget * UNDERUSED_BUDGET_RATIO) {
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
