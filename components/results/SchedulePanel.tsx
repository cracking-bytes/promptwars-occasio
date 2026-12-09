"use client";

import type { PlanResult } from "@/lib/schemas";
import { dayDate } from "./shared";

export function SchedulePanel({ r }: { r: PlanResult }) {
  const days = [...new Set(r.plan.schedule.map((s) => s.day))].sort((a, b) => a - b);
  return (
    <div className="space-y-6">
      {days.map((d) => (
        <div key={d}>
          {days.length > 1 && (
            <h3 className="display mb-2 text-xl font-bold">
              Day {d} <span className="text-base font-normal text-ink-2">{dayDate(r, d)}</span>
            </h3>
          )}
          <ol className="relative border-l-2 border-line pl-5">
            {r.plan.schedule
              .filter((s) => s.day === d)
              .map((s) => (
                <li key={s.id} className="relative pb-4 last:pb-0">
                  <span aria-hidden className={`absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-white ${s.exclusive ? "bg-ink" : "bg-ink-3"}`} />
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="w-28 shrink-0 tabular-nums font-bold text-ink">
                      {s.start}–{s.end}
                    </span>
                    <span className="font-bold">{s.title}</span>
                    {s.function && <span className="rounded bg-workhorse-soft px-1.5 py-0.5 text-xs font-bold text-workhorse">{s.function}</span>}
                    {s.exclusive ? <span className="text-xs text-ink-2">whole audience</span> : <span className="text-xs text-ink-3">parallel track</span>}
                  </div>
                  <p className="pl-0 text-sm text-ink-2 sm:pl-31">
                    {s.location && <span>{s.location}. </span>}
                    {s.details}
                  </p>
                </li>
              ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
