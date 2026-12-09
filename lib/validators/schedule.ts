/** Schedule rules: valid times, within event days/hours, no clashes between whole-audience items. */
import { type EventInput, type EventPlan, type ValidationFinding, toMinutes } from "../schemas";
import { SETUP_WINDOW_MIN, TEARDOWN_WINDOW_MIN } from "../config";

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
    if (a < dayStart - SETUP_WINDOW_MIN || b > dayEnd + TEARDOWN_WINDOW_MIN) {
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
