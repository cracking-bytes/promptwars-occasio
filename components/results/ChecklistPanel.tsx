"use client";

import { useEffect, useState } from "react";
import type { PlanResult } from "@/lib/schemas";

export function ChecklistPanel({ r }: { r: PlanResult }) {
  const storageKey = `occasio-check-${r.input.eventType}-${r.input.eventDate}-${r.plan.checklist.length}`;
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(storageKey) ?? "{}"));
    } catch {
      /* ignore */
    }
  }, [storageKey]);
  const toggle = (id: string) => {
    const next = { ...done, [id]: !done[id] };
    setDone(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  const count = r.plan.checklist.filter((c) => done[c.id]).length;
  const prio = { high: "High", medium: "Medium", low: "Low" } as const;
  return (
    <div>
      <p className="mb-3 text-sm text-ink-2" aria-live="polite">
        {count} of {r.plan.checklist.length} done. Sorted by due date. Ticks are saved in this browser.
      </p>
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {r.plan.checklist.map((c) => (
          <li key={c.id}>
            <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5">
              <input type="checkbox" className="mt-1 size-4 accent-[#0b7a6f]" checked={!!done[c.id]} onChange={() => toggle(c.id)} />
              <span className="flex-1">
                <span className={`font-bold ${done[c.id] ? "text-ink-3 line-through" : ""}`}>{c.item}</span>
                <span className="block text-sm text-ink-2">
                  {c.owner} · due {c.dueDate}
                </span>
              </span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold ${c.priority === "high" ? "bg-critic-soft text-critic" : c.priority === "medium" ? "bg-workhorse-soft text-workhorse" : "bg-paper text-ink-2"}`}>
                {prio[c.priority]}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
