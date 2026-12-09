/**
 * Profile-specific deterministic validators (enabled per Event Intelligence Profile).
 * Objective checks only: names, days, arithmetic, overlaps. Cultural completeness is left to the AI critic.
 */
import type { EventInput, EventPlan, ValidationFinding } from "../schemas";
import { toMinutes } from "../schemas";
import { PROFILES, type ProfileId } from "../profiles";
import { fmtMoney } from "./money";
import { GIFT_BUDGET_TOLERANCE, MONEY_TOLERANCE } from "../config";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Does a plan item belong to this function? Uses the explicit `function` tag, falling back to the title. */
function belongsTo(fn: string, item: { function?: string; title?: string; item?: string }): boolean {
  const f = norm(fn);
  if (item.function && norm(item.function) === f) return true;
  if (!item.function && (item.title ?? item.item ?? "") && norm(item.title ?? item.item ?? "").includes(f)) return true;
  return false;
}

/** Each declared function must be scheduled, on its declared day; tagged spend must fit its budget. */
export function checkFunctions(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  for (const fn of input.functions) {
    const slots = plan.schedule.filter((s) => belongsTo(fn.name, s));
    if (slots.length === 0) {
      out.push({
        code: "FUNCTION_NOT_SCHEDULED",
        severity: "major",
        taskId: "",
        message: `"${fn.name}" is not in the schedule.`,
        evidence: `no schedule item tagged function="${fn.name}"`,
        suggestedFix: `Add a time block for ${fn.name} on day ${fn.day}, tagged with function "${fn.name}".`,
        kind: "rule",
      });
      continue;
    }
    const guestFacing = slots.filter((s) => !/setup|set up|teardown|decor|prep/i.test(s.title));
    const wrongDay = (guestFacing.length ? guestFacing : slots).filter((s) => s.day !== fn.day);
    if (wrongDay.length) {
      out.push({
        code: "FUNCTION_WRONG_DAY",
        severity: "major",
        taskId: wrongDay[0].taskId,
        message: `"${fn.name}" is scheduled on day ${wrongDay[0].day}, but you set it for day ${fn.day}.`,
        evidence: `${wrongDay.map((s) => `${s.id} day ${s.day}`).join(", ")} ≠ day ${fn.day}`,
        suggestedFix: `Move ${fn.name} to day ${fn.day}.`,
        kind: "rule",
      });
    }
    if (fn.budget !== undefined && fn.budget > 0) {
      const lines = plan.budget.lines.filter((l) => l.function && norm(l.function) === norm(fn.name));
      const spend = lines.reduce((s, l) => s + l.amount, 0);
      if (spend > fn.budget + MONEY_TOLERANCE) {
        out.push({
          code: "FUNCTION_OVER_BUDGET",
          severity: "major",
          taskId: lines[0]?.taskId ?? "",
          message: `${fn.name} costs ${fmtMoney(spend, input.currency)} against its ${fmtMoney(fn.budget, input.currency)} budget.`,
          evidence: `${lines.length} line(s) tagged ${fn.name}, over by ${fmtMoney(spend - fn.budget, input.currency)}`,
          suggestedFix: `Trim ${fn.name}'s lines by ${fmtMoney(spend - fn.budget, input.currency)} or move spend to another function.`,
          kind: "rule",
        });
      }
    }
  }
  return out;
}

/** Same named space, same day, overlapping guest-facing activities = resource clash. */
export function checkVenueConflicts(plan: EventPlan): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const items = plan.schedule.filter((s) => norm(s.location));
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (a.day !== b.day || norm(a.location) !== norm(b.location)) continue;
      if (a.function && b.function && norm(a.function) === norm(b.function)) continue; // same function, same space: sub-segments
      if (a.exclusive && b.exclusive) continue; // already reported by SCHEDULE_CONFLICT
      const overlap = Math.min(toMinutes(a.end), toMinutes(b.end)) - Math.max(toMinutes(a.start), toMinutes(b.start));
      if (overlap > 0 && a.function && b.function) {
        out.push({
          code: "VENUE_DOUBLE_BOOKED",
          severity: "major",
          taskId: b.taskId,
          message: `${a.location} is used by "${a.title}" and "${b.title}" at the same time.`,
          evidence: `day ${a.day}: ${a.start}–${a.end} vs ${b.start}–${b.end} (${overlap} min overlap)`,
          suggestedFix: "Use a different space or add changeover time between the two functions.",
          kind: "rule",
        });
      }
    }
  return out;
}

export function checkVendorPayments(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  for (const l of plan.budget.lines) {
    if (!Number.isFinite(l.advance) || l.advance < 0 || l.advance > l.amount + MONEY_TOLERANCE) {
      out.push({
        code: "ADVANCE_INVALID",
        severity: "critical",
        taskId: l.taskId,
        message: `Advance for "${l.item}" is not between 0 and its cost.`,
        evidence: `advance ${fmtMoney(l.advance, input.currency)} vs amount ${fmtMoney(l.amount, input.currency)}`,
        suggestedFix: "Set the advance to a value between 0 and the line amount.",
        kind: "rule",
      });
    }
  }
  return out;
}

/** Items that must never appear in a plan for this profile. Dowry is illegal in India (Dowry Prohibition Act, 1961). */
export function checkProhibitedItems(plan: EventPlan): ValidationFinding[] {
  const re = /\b(dowry|dahej|dahez|varadakshina|varadhakshina)\b/i;
  const out: ValidationFinding[] = [];
  const hits = [
    ...plan.budget.lines.filter((l) => re.test(`${l.item} ${l.category} ${l.basis}`)).map((l) => ({ id: l.id, taskId: l.taskId, text: l.item })),
    ...plan.checklist.filter((c) => re.test(c.item)).map((c) => ({ id: c.id, taskId: c.taskId, text: c.item })),
  ];
  for (const h of hits)
    out.push({
      code: "PROHIBITED_ITEM",
      severity: "critical",
      taskId: h.taskId,
      message: `"${h.text}" refers to dowry, which is illegal in India and must not be planned.`,
      evidence: `item ${h.id}`,
      suggestedFix: "Remove this item entirely. Voluntary gifts or return gifts may be planned separately.",
      kind: "rule",
    });
  return out;
}

const GIFT_LINE = /hamper|gift|favou?r|giveaway|souvenir|return/i;

/**
 * Hampers & giveaways: every hamper is valid, the requested count is met, and the hampers' total cost
 * (quantity × unit cost) is actually covered by gift/hamper budget lines — so gifts can't silently sit outside the budget.
 */
export function checkHampers(plan: EventPlan, input: EventInput): ValidationFinding[] {
  const out: ValidationFinding[] = [];
  const hampers = plan.hampers ?? [];
  if (input.wantsHampers && hampers.length === 0) {
    out.push({
      code: "HAMPERS_MISSING",
      severity: "major",
      taskId: "",
      message: "You asked for hampers and giveaways, but the plan has none.",
      evidence: "plan.hampers is empty",
      suggestedFix: "Add hamper entries with recipients, quantity, contents, unit cost and handover time.",
      kind: "rule",
    });
    return out;
  }
  let total = 0;
  for (const h of hampers) {
    if (!Number.isInteger(h.quantity) || h.quantity < 1 || !Number.isFinite(h.unitCost) || h.unitCost < 0) {
      out.push({
        code: "HAMPER_INVALID",
        severity: "major",
        taskId: h.taskId,
        message: `"${h.name}" has an invalid quantity or unit cost.`,
        evidence: `quantity ${h.quantity}, unit cost ${h.unitCost}`,
        suggestedFix: "Use a whole quantity of at least 1 and a non-negative unit cost.",
        kind: "rule",
      });
      continue;
    }
    total += h.quantity * h.unitCost;
  }
  const qty = hampers.reduce((n, h) => n + (Number.isInteger(h.quantity) && h.quantity > 0 ? h.quantity : 0), 0);
  if (input.hamperCount > 0 && qty < input.hamperCount) {
    out.push({
      code: "HAMPER_COUNT_SHORT",
      severity: "major",
      taskId: hampers[0]?.taskId ?? "",
      message: `The plan has ${qty} hampers, but you asked for ${input.hamperCount}.`,
      evidence: `sum of quantities ${qty} < ${input.hamperCount}`,
      suggestedFix: `Plan at least ${input.hamperCount} hampers in total.`,
      kind: "rule",
    });
  }
  if (hampers.length) {
    const lines = plan.budget.lines.filter((l) => GIFT_LINE.test(`${l.category} ${l.item}`));
    const budgeted = lines.reduce((s, l) => s + l.amount, 0);
    if (total > budgeted * GIFT_BUDGET_TOLERANCE + MONEY_TOLERANCE) {
      out.push({
        code: "HAMPERS_NOT_BUDGETED",
        severity: "major",
        taskId: hampers[0].taskId,
        message: `Hampers cost ${fmtMoney(total, input.currency)}, but only ${fmtMoney(budgeted, input.currency)} is budgeted for gifts.`,
        evidence: `Σ quantity × unit cost = ${fmtMoney(total, input.currency)}; gift/hamper budget lines = ${fmtMoney(budgeted, input.currency)}`,
        suggestedFix: "Add or increase a 'Hampers & gifts' budget line to cover the hampers, or reduce quantities or contents.",
        kind: "rule",
      });
    }
  }
  return out;
}

export function runProfileValidators(plan: EventPlan, input: EventInput, profileId: ProfileId): ValidationFinding[] {
  const enabled = PROFILES[profileId].validators;
  return [
    ...(enabled.includes("functions") || input.functions.length ? checkFunctions(plan, input) : []),
    ...checkVenueConflicts(plan),
    ...(enabled.includes("vendorPayments") || input.trackVendorPayments ? checkVendorPayments(plan, input) : []),
    ...(enabled.includes("prohibitedItems") ? checkProhibitedItems(plan) : []),
    ...(enabled.includes("hampers") || input.wantsHampers || (plan.hampers ?? []).length ? checkHampers(plan, input) : []),
  ];
}
