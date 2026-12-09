import type { PlanResult } from "@/lib/schemas";

/** Brand-derived categorical palette for charts. */
export const PALETTE = ["#5b9dff", "#ffb400", "#4fd6c6", "#ff7a8a", "#b18cff", "#7fd47a", "#ff9f5a", "#9aa7c7", "#e879b9", "#3fa9f5"];

export function Metric({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="bg-white px-4 py-3">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`display text-2xl font-bold tabular-nums ${warn ? "text-critic" : "text-ink"}`}>{value}</dd>
      <dd className={`text-xs ${warn ? "font-bold text-critic" : "text-ink-3"}`}>{sub}</dd>
    </div>
  );
}

export function taskTitle(r: PlanResult, id: string) {
  return r.taskPlan.tasks.find((t) => t.id === id)?.title ?? id;
}

export function dayDate(r: PlanResult, day: number) {
  const d = new Date(r.input.eventDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + day - 1);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** Function-wise budget: planned spend per function vs the organiser's per-function budget. */
