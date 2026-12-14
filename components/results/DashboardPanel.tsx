"use client";

import { useEffect, useState } from "react";
import type { PlanResult } from "@/lib/schemas";
import { type EditedResult, spendBySource, vendorCategoryOf } from "@/lib/planEdits";
import { fmtMoney } from "@/lib/validators";
import { todayIST } from "@/lib/today";
import { useChecklistTicks } from "@/lib/usePlanState";
import { GIFT_BUDGET_TOLERANCE, MONEY_TOLERANCE } from "@/lib/config";
import type { EditControl } from "./LineActions";
import { dayDate } from "./shared";

type Go = (tab: "budget" | "schedule" | "checklist" | "risks" | "hampers" | "vendors") => void;

function Card({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-4 ${className}`} aria-label={title}>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="display text-lg font-bold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const linkBtn = "text-sm font-bold text-ink-2 underline underline-offset-4 hover:text-ink";

function daysUntil(date: string, today: string): number {
  return Math.round((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86_400_000);
}

const PRICING_CHIP = {
  quoted: { label: "Quoted", cls: "bg-mastermind-soft text-mastermind" },
  listed: { label: "Listed", cls: "bg-validator-soft text-validator" },
  live: { label: "Live listing", cls: "bg-workhorse-soft text-workhorse" },
  swapped: { label: "Listed (your swap)", cls: "bg-validator-soft text-validator" },
  estimate: { label: "AI estimate", cls: "bg-paper text-ink-2 ring-1 ring-line" },
} as const;

const VENDOR_LABEL = { venue: "Venue", caterer: "Catering", decorator: "Decor", photographer: "Photography" } as const;

export function DashboardPanel({ base, edited, ctl, go }: { base: PlanResult; edited: EditedResult; ctl: EditControl; go: Go }) {
  const r = edited.result;
  const m = (n: number) => fmtMoney(n, r.input.currency);
  const today = todayIST();
  const days = daysUntil(r.input.eventDate, today);
  const [done, toggle] = useChecklistTicks(r);

  // Budget by how it was priced
  const src = spendBySource(edited);
  const allocated = r.totals.allocated;
  const pct = (n: number) => (r.input.budget > 0 ? Math.max(0, (n / r.input.budget) * 100) : 0);
  const over = r.totals.remaining < 0;

  // Checklist: open items by due date
  const items = [...r.plan.checklist].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const doneCount = items.filter((c) => done[c.id]).length;
  const open = items.filter((c) => !done[c.id]);
  const overdue = open.filter((c) => c.dueDate < today).length;

  // Vendors in the plan, one row per budget line that is for a vendor
  const vendors = r.sourcing?.vendors ?? [];
  const vendorLines = r.plan.budget.lines.map((l) => ({ l, cat: vendorCategoryOf(l, vendors) })).filter((x) => x.cat);
  const quotedN = vendorLines.filter(({ l }) => edited.pricing[l.id] === "quoted").length;

  // Schedule glance: functions per day, else the first slots
  const fns = [...r.input.functions].sort((a, b) => a.day - b.day);
  const firstSlots = [...r.plan.schedule].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)).slice(0, 4);

  // Risks: highest likelihood × impact first
  const w = { low: 1, medium: 2, high: 3 } as const;
  const risks = [...r.plan.risks].sort((a, b) => w[b.likelihood] * w[b.impact] - w[a.likelihood] * w[a.impact]).slice(0, 3);

  // Hampers
  const hampers = r.plan.hampers ?? [];
  const products = r.sourcing?.products ?? [];
  const unit = (h: (typeof hampers)[number]) => (h.items.length ? h.items.reduce((s, i) => s + (products.find((p) => p.id === i.sourceId)?.price ?? 0) * i.qty, 0) : h.unitCost);
  const hamperTotal = hampers.reduce((s, h) => s + h.quantity * unit(h), 0);
  const giftLines = r.plan.budget.lines.filter((l) => /hamper|gift|favou?r|giveaway|souvenir|return/i.test(`${l.category} ${l.item}`)).reduce((s, l) => s + l.amount, 0);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Countdown */}
        <Card title="Countdown">
          <p className="display text-5xl font-bold tabular-nums">{days > 0 ? days : days === 0 ? "Today" : "Done"}</p>
          <p className="mt-1 text-ink-2">
            {days > 1 ? "days to go" : days === 1 ? "day to go" : days === 0 ? "it's the big day" : `${-days} day(s) ago`} ·{" "}
            {new Date(r.input.eventDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </p>
          <p className="mt-2 text-sm text-ink-3">
            {r.input.guests} guests{r.input.location ? ` · ${r.input.location}` : ""}
            {r.input.durationDays > 1 ? ` · ${r.input.durationDays} days` : ""}
          </p>
        </Card>

        {/* Health */}
        <Card title="Plan health">
          <p className={`display text-2xl font-bold ${edited.blocking ? "text-critic" : "text-validator"}`}>{edited.blocking ? `${edited.blocking} blocking finding${edited.blocking === 1 ? "" : "s"}` : "All code checks pass"}</p>
          <p className="mt-1 text-sm text-ink-2">
            Code re-checks the plan{edited.active ? " with your changes" : ""} every time it changes: budget, schedule, deadlines, capacity, listed prices.
          </p>
          {edited.newFindings.length > 0 && (
            <ul className="mt-2 space-y-1 text-sm">
              {edited.newFindings.slice(0, 3).map((f, i) => (
                <li key={i} className="text-critic">
                  New: {f.message}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-ink-3">The AI team&apos;s verdict above is for the plan as generated; re-plan to have the agents review your changes.</p>
        </Card>

        {/* Checklist progress */}
        <Card title="Checklist" action={<button className={linkBtn} onClick={() => go("checklist")}>All items</button>}>
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-bold">
              {doneCount} of {items.length} done
            </span>
            {overdue > 0 && <span className="font-bold text-critic">{overdue} overdue</span>}
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={`${doneCount} of ${items.length} checklist items done`}>
            <div className="h-full bg-validator" style={{ width: `${items.length ? (doneCount / items.length) * 100 : 0}%` }} />
          </div>
          <ul className="mt-3 space-y-1.5">
            {open.slice(0, 4).map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-0.5 size-4 accent-[#0b7a6f]" checked={false} onChange={() => toggle(c.id)} />
                  <span className="min-w-0 flex-1">
                    <span className="font-bold">{c.item}</span>
                    <span className={`block text-xs ${c.dueDate < today ? "font-bold text-critic" : "text-ink-3"}`}>
                      {c.dueDate < today ? "Overdue · " : ""}due {c.dueDate} · {c.owner}
                    </span>
                  </span>
                </label>
              </li>
            ))}
            {open.length === 0 && <li className="text-sm font-bold text-validator">Everything is ticked off.</li>}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Budget */}
        <Card title="Budget" action={<button className={linkBtn} onClick={() => go("budget")}>Line by line</button>}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="display text-3xl font-bold tabular-nums">
              {m(r.totals.total)} <span className="text-base font-normal text-ink-2">of {m(r.input.budget)}</span>
            </p>
            <p className={`text-sm font-bold ${over ? "text-critic" : "text-ink-2"}`}>{over ? `${m(-r.totals.remaining)} over budget` : `${m(r.totals.remaining)} unallocated`}</p>
          </div>
          <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-line" role="img" aria-label={`Quoted ${m(src.quoted)}, listed ${m(src.listed)}, estimated ${m(src.estimate)}, reserve ${m(r.totals.contingency)}`}>
            <div className="h-full bg-mastermind" style={{ width: `${pct(src.quoted)}%` }} />
            <div className="h-full bg-validator" style={{ width: `${pct(src.listed)}%` }} />
            <div className="h-full bg-ink-3" style={{ width: `${pct(src.estimate)}%` }} />
            <div className="h-full bg-workhorse-bright" style={{ width: `${pct(r.totals.contingency)}%` }} />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {[
              ["Quoted by vendors", src.quoted, "bg-mastermind"],
              ["Listed prices", src.listed, "bg-validator"],
              ["AI estimates", src.estimate, "bg-ink-3"],
              ["Reserve", r.totals.contingency, "bg-workhorse-bright"],
            ].map(([k, v, c]) => (
              <div key={k as string}>
                <dt className="flex items-center gap-1.5 text-ink-2">
                  <span aria-hidden className={`size-2.5 rounded-sm ${c}`} />
                  {k}
                </dt>
                <dd className="font-bold tabular-nums">{m(v as number)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-ink-2">
            {allocated > 0 ? `${Math.round(((src.quoted + src.listed) / allocated) * 100)}% of planned spend is backed by a real quote or listing.` : ""} Per guest: {m(r.totals.total / r.input.guests)}.
          </p>
        </Card>

        {/* What-if */}
        <WhatIf base={base} edited={edited} ctl={ctl} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Vendors */}
        <Card title="Vendors" action={<button className={linkBtn} onClick={() => go("vendors")}>Shortlist &amp; quotes</button>}>
          {vendorLines.length === 0 ? (
            <p className="text-sm text-ink-2">No vendor lines in this plan.</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-ink-2">
                {quotedN} of {vendorLines.length} vendor line{vendorLines.length === 1 ? "" : "s"} have a real quote.
              </p>
              <ul className="divide-y divide-line">
                {vendorLines.slice(0, 6).map(({ l, cat }) => {
                  const chip = PRICING_CHIP[edited.pricing[l.id] ?? "estimate"];
                  return (
                    <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                      <span className="w-24 shrink-0 text-ink-3">{VENDOR_LABEL[cat!]}</span>
                      <span className="min-w-0 flex-1 font-bold">{l.item}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${chip.cls}`}>{chip.label}</span>
                      <span className="w-24 text-right font-bold tabular-nums">{m(l.amount)}</span>
                    </li>
                  );
                })}
              </ul>
              {quotedN < vendorLines.length && (
                <button className="mt-2 rounded-lg bg-ink px-3 py-1.5 text-sm font-bold text-paper" onClick={() => go("budget")}>
                  Enter quotes you received
                </button>
              )}
            </>
          )}
        </Card>

        {/* Schedule */}
        <Card title="Schedule" action={<button className={linkBtn} onClick={() => go("schedule")}>Full timeline</button>}>
          {fns.length > 0 ? (
            <ol className="space-y-1.5 text-sm">
              {fns.map((f) => (
                <li key={f.name} className="flex gap-3">
                  <span className="w-28 shrink-0 text-ink-3">
                    Day {f.day}, {dayDate(r, f.day)}
                  </span>
                  <span className="font-bold">{f.name}</span>
                  <span className="ml-auto tabular-nums text-ink-2">{f.guests} guests</span>
                </li>
              ))}
            </ol>
          ) : (
            <ol className="space-y-1.5 text-sm">
              {firstSlots.map((s) => (
                <li key={s.id} className="flex gap-3">
                  <span className="w-24 shrink-0 tabular-nums text-ink-3">
                    {r.input.durationDays > 1 ? `D${s.day} ` : ""}
                    {s.start}–{s.end}
                  </span>
                  <span className="font-bold">{s.title}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        {/* Risks */}
        <Card title="Top risks" action={<button className={linkBtn} onClick={() => go("risks")}>All risks</button>}>
          <ul className="space-y-2 text-sm">
            {risks.map((k) => (
              <li key={k.id}>
                <span className="font-bold">{k.risk}</span>
                <span className="ml-1.5 rounded bg-critic-soft px-1.5 py-0.5 text-xs font-bold text-critic">
                  {k.likelihood} likelihood · {k.impact} impact
                </span>
                <span className="block text-ink-2">{k.mitigation}</span>
              </li>
            ))}
          </ul>
        </Card>

        {/* Hampers or payments */}
        {hampers.length > 0 ? (
          <Card title="Hampers" action={<button className={linkBtn} onClick={() => go("hampers")}>Items</button>}>
            <p className="display text-3xl font-bold tabular-nums">{hampers.reduce((s, h) => s + h.quantity, 0).toLocaleString("en-IN")}</p>
            <p className="text-sm text-ink-2">
              hampers in {hampers.length} kind{hampers.length === 1 ? "" : "s"}, {m(hamperTotal)} in total
            </p>
            <p className={`mt-2 text-sm font-bold ${hamperTotal <= giftLines * GIFT_BUDGET_TOLERANCE + MONEY_TOLERANCE ? "text-validator" : "text-critic"}`}>
              {hamperTotal <= giftLines * GIFT_BUDGET_TOLERANCE + MONEY_TOLERANCE ? "Covered by the gift budget" : `Short by ${m(hamperTotal - giftLines)} against the gift budget`}
            </p>
          </Card>
        ) : (
          <Card title="Payments">
            {(() => {
              const adv = r.plan.budget.lines.reduce((s, l) => s + (l.advance || 0), 0);
              return (
                <p className="text-sm text-ink-2">
                  <strong className="text-ink">{m(adv)}</strong> due as advances at booking, <strong className="text-ink">{m(allocated - adv)}</strong> payable later.
                </p>
              );
            })()}
          </Card>
        )}
      </div>

      {edited.changes.length > 0 && (
        <Card title="Your changes (applied by code)">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {edited.changes.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/** What-if: change guests or budget and see the plan re-priced and re-checked by code instantly. */
function WhatIf({ base, edited, ctl }: { base: PlanResult; edited: EditedResult; ctl: EditControl }) {
  const g0 = base.input.guests;
  const b0 = base.input.budget;
  const m = (n: number) => fmtMoney(n, base.input.currency);
  const [guests, setGuests] = useState(ctl.edits.whatIf?.guests ?? g0);
  const [budget, setBudget] = useState(ctl.edits.whatIf?.budget ?? b0);
  // keep the sliders in sync when edits are reset elsewhere
  useEffect(() => {
    setGuests(ctl.edits.whatIf?.guests ?? g0);
    setBudget(ctl.edits.whatIf?.budget ?? b0);
  }, [ctl.edits.whatIf, g0, b0]);
  // apply after the user pauses, so dragging stays smooth
  useEffect(() => {
    const t = setTimeout(() => {
      const whatIf = { ...(guests !== g0 ? { guests } : {}), ...(budget !== b0 ? { budget } : {}) };
      const cur = ctl.edits.whatIf ?? {};
      if (cur.guests !== whatIf.guests || cur.budget !== whatIf.budget) ctl.setEdits({ ...ctl.edits, whatIf: Object.keys(whatIf).length ? whatIf : undefined });
    }, 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when the slider values change
  }, [guests, budget]);

  const step = Math.max(1000, Math.round(b0 / 200 / 1000) * 1000);
  const r = edited.result;
  return (
    <section className="rounded-2xl border border-mastermind/40 bg-mastermind-soft/40 p-4" aria-label="What if">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3 className="display text-lg font-bold">What if…</h3>
        {(guests !== g0 || budget !== b0) && (
          <button
            className="text-sm font-bold underline underline-offset-4"
            onClick={() => {
              setGuests(g0);
              setBudget(b0);
            }}
          >
            Reset
          </button>
        )}
      </div>
      <p className="mb-3 text-sm text-ink-2">Change the numbers: code re-prices listings and re-runs every check instantly. No AI call.</p>
      <label className="block text-sm">
        <span className="flex justify-between font-bold">
          Guests <span className="tabular-nums">{guests.toLocaleString("en-IN")}</span>
        </span>
        <input type="range" className="w-full accent-[#5b9dff]" min={Math.max(1, Math.round(g0 * 0.25))} max={Math.round(g0 * 2)} value={guests} onChange={(e) => setGuests(Number(e.target.value))} />
      </label>
      <label className="mt-2 block text-sm">
        <span className="flex justify-between font-bold">
          Budget <span className="tabular-nums">{m(budget)}</span>
        </span>
        <input type="range" className="w-full accent-[#5b9dff]" min={Math.round(b0 * 0.5)} max={Math.round(b0 * 2)} step={step} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
      </label>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
        <div>
          <dt className="text-ink-2">Planned</dt>
          <dd className="font-bold tabular-nums">{m(r.totals.total)}</dd>
        </div>
        <div>
          <dt className="text-ink-2">{r.totals.remaining < 0 ? "Over by" : "Left"}</dt>
          <dd className={`font-bold tabular-nums ${r.totals.remaining < 0 ? "text-critic" : ""}`}>{m(Math.abs(r.totals.remaining))}</dd>
        </div>
        <div>
          <dt className="text-ink-2">Code checks</dt>
          <dd className={`font-bold ${edited.blocking ? "text-critic" : "text-validator"}`}>{edited.blocking ? `${edited.blocking} blocking` : "Pass"}</dd>
        </div>
      </dl>
    </section>
  );
}
