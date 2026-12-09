"use client";

import type { PlanResult } from "@/lib/schemas";

export function RisksPanel({ r }: { r: PlanResult }) {
  const lvl = (s: string) => (s === "high" ? "text-critic font-bold" : s === "medium" ? "text-workhorse font-bold" : "text-ink-2");
  return (
    <div className="space-y-6">
      <ul className="grid gap-3 md:grid-cols-2">
        {r.plan.risks.map((k) => (
          <li key={k.id} className="rounded-xl border border-line bg-white p-3">
            <p className="font-bold">{k.risk}</p>
            <p className="mt-0.5 text-sm">
              Likelihood <span className={lvl(k.likelihood)}>{k.likelihood}</span>, impact <span className={lvl(k.impact)}>{k.impact}</span>
            </p>
            <p className="mt-1.5 text-sm text-ink-2">
              <span className="font-bold text-ink">Plan B: </span>
              {k.mitigation}
            </p>
          </li>
        ))}
      </ul>
      <div>
        <h3 className="display mb-2 text-xl font-bold">Assumptions the agents made</h3>
        <ul className="list-disc space-y-1 pl-5 text-[15px]">
          {r.plan.assumptions.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      </div>
      {r.compromises.length > 0 && (
        <div>
          <h3 className="display mb-2 text-xl font-bold">Trade-offs accepted to fit the budget</h3>
          <ul className="list-disc space-y-1 pl-5 text-[15px]">
            {r.compromises.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
