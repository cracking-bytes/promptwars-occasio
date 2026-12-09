/** Checklist rules: real dates, between today and the event (wrap-up tasks may come after). */
import { type EventInput, type EventPlan, type ValidationFinding, addDays } from "../schemas";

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
