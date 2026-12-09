/** Money helpers shared by validators and the UI. */
import type { EventPlan } from "../schemas";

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
