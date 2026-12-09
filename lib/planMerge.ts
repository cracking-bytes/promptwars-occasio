/**
 * Pure plan transformations used by the orchestrator: sorting, renumbering, merging a targeted revision,
 * and building the slimmed-down plan sent to revision prompts.
 */
import { type EventPlan, type Revision, toMinutes } from "./schemas";

const bySchedule = (a: { day: number; start: string }, b: { day: number; start: string }) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start);
const byDue = (a: { dueDate: string }, b: { dueDate: string }) => a.dueDate.localeCompare(b.dueDate);

/** Stable, readable ids after every change (S1…, B1…, C1…, R1…, H1…). */
export function renumber(plan: EventPlan): EventPlan {
  return {
    ...plan,
    schedule: plan.schedule.map((x, i) => ({ ...x, id: `S${i + 1}` })),
    budget: { ...plan.budget, lines: plan.budget.lines.map((x, i) => ({ ...x, id: `B${i + 1}` })) },
    checklist: plan.checklist.map((x, i) => ({ ...x, id: `C${i + 1}` })),
    risks: plan.risks.map((x, i) => ({ ...x, id: `R${i + 1}` })),
    hampers: (plan.hampers ?? []).map((x, i) => ({ ...x, id: `H${i + 1}` })),
  };
}

/** Chronological schedule, checklist by due date, then renumbered. */
export function sortPlan(plan: EventPlan): EventPlan {
  return renumber({ ...plan, schedule: [...plan.schedule].sort(bySchedule), checklist: [...plan.checklist].sort(byDue) });
}

/** Replace the items of revised tasks with the revision's items; everything else is kept as-is. */
export function mergeRevision(plan: EventPlan, rev: Revision, revised: string[]): EventPlan {
  const keep = <T extends { taskId: string }>(arr: T[]) => arr.filter((x) => !revised.includes(x.taskId));
  const onlyRevised = <T extends { taskId: string }>(arr: T[]) => arr.filter((x) => revised.includes(x.taskId));
  return sortPlan({
    schedule: [...keep(plan.schedule), ...onlyRevised(rev.schedule)],
    budget: { lines: [...keep(plan.budget.lines), ...onlyRevised(rev.budgetLines)], contingency: rev.contingency },
    checklist: [...keep(plan.checklist), ...onlyRevised(rev.checklist)],
    risks: [...keep(plan.risks), ...onlyRevised(rev.risks)],
    hampers: [...keep(plan.hampers ?? []), ...onlyRevised(rev.hampers ?? [])],
    assumptions: rev.assumptions.length ? rev.assumptions : plan.assumptions,
  });
}

/**
 * What a revision prompt needs to see: the full schedule (to avoid new clashes) and the contingency,
 * but only the budget/checklist/risk/hamper items of the tasks being revised. Kept items are summarised
 * separately as <kept_items>, so re-sending them in full would only cost tokens.
 */
export function planForRevision(plan: EventPlan, revised: string[]): EventPlan {
  const mine = <T extends { taskId: string }>(arr: T[]) => arr.filter((x) => revised.includes(x.taskId));
  return {
    schedule: plan.schedule,
    budget: { lines: mine(plan.budget.lines), contingency: plan.budget.contingency },
    checklist: mine(plan.checklist),
    risks: mine(plan.risks),
    hampers: mine(plan.hampers ?? []),
    assumptions: plan.assumptions,
  };
}

/** Short descriptions of items owned by tasks that are NOT being revised (so the revision can't duplicate them). */
export function keptItems(plan: EventPlan, revised: string[]): string[] {
  return [
    ...plan.budget.lines.filter((l) => !revised.includes(l.taskId)).map((l) => `budget: ${l.item} (${l.amount})`),
    ...(plan.hampers ?? []).filter((h) => !revised.includes(h.taskId)).map((h) => `hamper: ${h.name} × ${h.quantity}`),
  ];
}
