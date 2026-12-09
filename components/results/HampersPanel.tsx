"use client";

import type { PlanResult } from "@/lib/schemas";
import { fmtMoney } from "@/lib/validators";
import { Metric } from "./shared";

export function HampersPanel({ r }: { r: PlanResult }) {
  const m = (n: number) => fmtMoney(n, r.input.currency);
  const hampers = r.plan.hampers ?? [];
  const total = hampers.reduce((s, h) => s + h.quantity * h.unitCost, 0);
  const count = hampers.reduce((s, h) => s + h.quantity, 0);
  const giftLines = r.plan.budget.lines.filter((l) => /hamper|gift|favou?r|giveaway|souvenir|return/i.test(`${l.category} ${l.item}`)).reduce((s, l) => s + l.amount, 0);
  const covered = total <= giftLines * 1.02 + 0.5;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
        <Metric label="Hampers" value={count.toLocaleString("en-IN")} sub={`${hampers.length} kind${hampers.length === 1 ? "" : "s"}`} />
        <Metric label="Total cost" value={m(total)} sub="estimated" />
        <Metric label="In the budget" value={covered ? "Covered" : "Short"} sub={`${m(giftLines)} set aside for gifts`} warn={!covered} />
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {hampers.map((h) => (
          <li key={h.id} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="display text-lg font-bold">{h.name}</p>
                <p className="text-sm text-ink-2">For {h.recipients}</p>
              </div>
              {h.function && <span className="shrink-0 rounded bg-workhorse-soft px-1.5 py-0.5 text-xs font-bold text-workhorse">{h.function}</span>}
            </div>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {h.contents.map((c) => (
                <li key={c} className="rounded-full bg-paper px-2.5 py-1 text-sm">
                  {c}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-line pt-3 text-sm">
              <span className="text-ink-2">
                {h.quantity} × {m(h.unitCost)}
              </span>
              <span className="font-bold tabular-nums">{m(h.quantity * h.unitCost)}</span>
            </div>
            {h.handover && <p className="mt-1 text-sm text-ink-2">Handed over: {h.handover}</p>}
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-3">Unit costs are estimates. Code checks that the hampers&apos; total is covered by your gift budget lines.</p>
    </div>
  );
}
