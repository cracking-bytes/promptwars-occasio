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
import { WhatsAppIcon } from "./ChecklistPanel";
import { digestText, toRemind, whatsappUrl } from "@/lib/reminders";

type Go = (tab: "budget" | "schedule" | "checklist" | "risks" | "hampers" | "vendors") => void;

/** One dashboard tile. `aria-label` makes each a named region (screen-reader landmarks + tests). */
function Card({ title, action, children, className = "", id }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`flex scroll-mt-28 flex-col rounded-[1.5rem] bg-white p-5 ring-1 ring-line sm:p-6 ${className}`} aria-label={title}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="display text-xl font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const linkBtn = "shrink-0 rounded-full px-3 py-1 text-sm font-semibold text-ink-2 ring-1 ring-line transition-colors hover:text-ink hover:ring-ink-3";

const DAY = 86_400_000;
const t = (d: string) => Date.parse(d + "T00:00:00Z");
function daysUntil(date: string, today: string): number {
  return Math.round((t(date) - t(today)) / DAY);
}
/** "in 5 days", "today", "3 days late" */
function rel(due: string, today: string): string {
  const n = daysUntil(due, today);
  if (n === 0) return "due today";
  if (n === 1) return "due tomorrow";
  if (n > 1) return `in ${n} days`;
  return n === -1 ? "1 day late" : `${-n} days late`;
}
const shortDate = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });

const PRICING_CHIP = {
  quoted: { label: "Quoted", cls: "bg-mastermind-soft text-mastermind" },
  listed: { label: "Listed", cls: "bg-validator-soft text-validator" },
  live: { label: "Live listing", cls: "bg-workhorse-soft text-workhorse" },
  swapped: { label: "Listed (your swap)", cls: "bg-validator-soft text-validator" },
  estimate: { label: "AI estimate", cls: "text-ink-2 ring-1 ring-line" },
} as const;

const VENDOR_LABEL = { venue: "Venue", caterer: "Catering", decorator: "Decor", photographer: "Photography" } as const;

/** Budget segments: same hues as the rest of the site (quoted = indigo, listed = teal, estimate = muted, reserve = marigold). */
const SEG = { quoted: "#7fb1ff", listed: "#4fd6c6", estimate: "#8e8ab3", reserve: "#ffd9a8" };

export function DashboardPanel({ base, edited, ctl, go }: { base: PlanResult; edited: EditedResult; ctl: EditControl; go: Go }) {
  const r = edited.result;
  const m = (n: number) => fmtMoney(n, r.input.currency);
  const today = todayIST();
  const days = daysUntil(r.input.eventDate, today);
  const [done, toggle] = useChecklistTicks(r);

  // Budget by how it was priced
  const src = spendBySource(edited);
  const allocated = r.totals.allocated;
  const over = r.totals.remaining < 0;
  const backed = allocated > 0 ? Math.round(((src.quoted + src.listed) / allocated) * 100) : 0;
  const advances = r.plan.budget.lines.reduce((s, l) => s + (l.advance || 0), 0);

  // Checklist: open items by due date
  const items = [...r.plan.checklist].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const doneCount = items.filter((c) => done[c.id]).length;
  const open = items.filter((c) => !done[c.id]);
  const remind = toRemind(items, done, today);
  const overdue = open.filter((c) => c.dueDate < today).length;

  // Runway: from today (or the earliest deadline, if that's sooner) to the event, every deadline a tick
  const start = [today, ...items.map((c) => c.dueDate)].sort()[0];
  const end = r.input.eventDate > start ? r.input.eventDate : today;
  const span = Math.max(DAY, t(end) - t(start));
  const at = (d: string) => Math.min(100, Math.max(0, ((t(d) - t(start)) / span) * 100));

  // Vendors in the plan, one row per budget line that is for a vendor
  const vendors = r.sourcing?.vendors ?? [];
  const vendorLines = r.plan.budget.lines.map((l) => ({ l, cat: vendorCategoryOf(l, vendors) })).filter((x) => x.cat);
  const quotedN = vendorLines.filter(({ l }) => edited.pricing[l.id] === "quoted").length;

  // Schedule: functions grouped by day, else the first slots
  const fns = [...r.input.functions].sort((a, b) => a.day - b.day);
  const byDay = fns.reduce<Record<number, typeof fns>>((acc, f) => ((acc[f.day] ??= []).push(f), acc), {});
  const firstSlots = [...r.plan.schedule].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start)).slice(0, 5);

  // Risks: highest likelihood × impact first
  const w = { low: 1, medium: 2, high: 3 } as const;
  const risks = [...r.plan.risks].sort((a, b) => w[b.likelihood] * w[b.impact] - w[a.likelihood] * w[a.impact]).slice(0, 3);

  // Hampers
  const hampers = r.plan.hampers ?? [];
  const products = r.sourcing?.products ?? [];
  const unit = (h: (typeof hampers)[number]) => (h.items.length ? h.items.reduce((s, i) => s + (products.find((p) => p.id === i.sourceId)?.price ?? 0) * i.qty, 0) : h.unitCost);
  const hamperTotal = hampers.reduce((s, h) => s + h.quantity * unit(h), 0);
  const giftLines = r.plan.budget.lines.filter((l) => /hamper|gift|favou?r|giveaway|souvenir|return/i.test(`${l.category} ${l.item}`)).reduce((s, l) => s + l.amount, 0);
  const hampersCovered = hamperTotal <= giftLines * GIFT_BUDGET_TOLERANCE + MONEY_TOLERANCE;

  const ring = items.length ? doneCount / items.length : 0;
  const thirdCol = hampers.length > 0 || advances > 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-12">
      {/* KPI tiles */}
      <Kpi
        region="Countdown"
        id="dash-overview"
        color="#ffd9a8"
        icon={ICONS.calendar}
        label={days > 1 ? "Days to go" : days === 1 ? "Day to go" : days === 0 ? "The big day" : "Event done"}
        value={days > 0 ? String(days) : days === 0 ? "Today" : `${-days}d ago`}
        sub={new Date(r.input.eventDate + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
      />
      <Kpi
        color="#7fb1ff"
        icon={ICONS.wallet}
        label="Planned spend"
        value={compact(r.totals.total, r.input.currency)}
        sub={over ? `${m(-r.totals.remaining)} over budget` : `of ${m(r.input.budget)}, ${Math.round((r.totals.total / Math.max(1, r.input.budget)) * 100)}% used`}
        warn={over}
      />
      <Kpi color="#4fd6c6" icon={ICONS.check} label="Tasks done" value={`${doneCount}/${items.length}`} sub={overdue > 0 ? `${overdue} overdue` : open.length ? `next ${rel(open[0].dueDate, today)}` : "all ticked off"} warn={overdue > 0} />
      <Kpi
        region="Plan health"
        color={edited.blocking ? "#ff7a8a" : "#4fd6c6"}
        icon={ICONS.shield}
        label="Plan health"
        value={edited.blocking ? String(edited.blocking) : "All clear"}
        sub={`${edited.blocking ? `blocking finding${edited.blocking === 1 ? "" : "s"}, ` : ""}${edited.active ? "your changes re-checked" : "re-checked live by code"}`}
      />

      {edited.newFindings.length > 0 && (
        <div role="status" className="rounded-[1.25rem] bg-critic-soft px-5 py-3 text-sm text-critic ring-1 ring-critic/30 col-span-2 lg:col-span-12">
          <strong>Your changes created {edited.newFindings.length} new finding{edited.newFindings.length === 1 ? "" : "s"}:</strong> {edited.newFindings.slice(0, 3).map((f) => f.message).join(" ")}
        </div>
      )}

      {/* Deadline runway */}
      <Card title="Deadlines" className="relative overflow-hidden col-span-2 lg:col-span-8" action={<button className={linkBtn} onClick={() => go("checklist")}>Checklist</button>}>
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,rgba(255,95,162,.16),transparent)]" />
        {/* runway */}
        <div className="relative">
          <div
            className="relative h-10"
            role="img"
            aria-label={`Checklist deadlines between ${shortDate(start)} and the event on ${shortDate(end)}: ${doneCount} done, ${overdue} overdue, ${open.length - overdue} upcoming.`}
          >
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-line" />
            <div className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,#5b8cff,#ff5fa2)]" style={{ width: `${at(today)}%` }} />
            {items.map((c) => {
              const state = done[c.id] ? "done" : c.dueDate < today ? "late" : "next";
              return (
                <span
                  key={c.id}
                  title={`${c.item}, due ${shortDate(c.dueDate)}`}
                  className={`absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${state === "done" ? "bg-validator" : state === "late" ? "bg-critic" : "bg-[#ffd9a8]"}`}
                  style={{ left: `${at(c.dueDate)}%` }}
                />
              );
            })}
            <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-4 ring-white" style={{ left: `${at(today)}%` }} />
            <span className="absolute right-0 top-1/2 grid size-6 -translate-y-1/2 translate-x-1/2 place-items-center rounded-full bg-[#ff5fa2] text-[11px] text-white" aria-hidden>
              ★
            </span>
          </div>
          <div className="mt-1 flex justify-between text-xs text-ink-3">
            <span>{start === today ? "Today" : shortDate(start)}</span>
            <span>Event, {shortDate(end)}</span>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2" aria-hidden>
            <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-validator" />Done</li>
            <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-critic" />Overdue</li>
            <li className="flex items-center gap-1.5"><span className="h-3 w-1 rounded-full bg-[#ffd9a8]" />Upcoming deadline</li>
          </ul>
        </div>

        {open.length > 0 && (
          <div className="relative mt-6 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
            {open.slice(0, 2).map((c) => (
              <div key={c.id} className="min-w-0">
                <p className={`text-xs font-semibold ${c.dueDate < today ? "text-critic" : "text-[#ffd9a8]"}`}>Next up, {rel(c.dueDate, today)}</p>
                <p className="truncate font-semibold">{c.item}</p>
                <p className="text-sm text-ink-3">{c.owner}</p>
              </div>
            ))}
          </div>
        )}
        {remind.items.length > 0 && (
          <a
            href={whatsappUrl(digestText(remind.items, r.input, today))}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-4 inline-flex items-center gap-1.5 self-start text-sm font-bold text-[#3ddc84] underline-offset-4 hover:underline"
          >
            <WhatsAppIcon />
            Send {remind.thisWeek ? "this week's" : "the next"} to-dos on WhatsApp
          </a>
        )}
        <p className="mt-auto pt-5 text-xs text-ink-3">The AI team&apos;s verdict is for the plan as generated; code re-checks your changes, and re-planning has the agents review them.</p>
      </Card>

      {/* What-if */}
      <div className="col-span-2 lg:col-span-4">
        <WhatIf base={base} edited={edited} ctl={ctl} />
      </div>

      {/* Budget: donut by how each rupee was priced */}
      <Card id="dash-budget" title="Budget" className="col-span-2 lg:col-span-7" action={<button className={linkBtn} onClick={() => go("budget")}>Line by line</button>}>
        <div className="grid items-center gap-6 sm:grid-cols-[13rem_1fr]">
          <Donut
            total={r.totals.total}
            label={compact(r.totals.total, r.input.currency)}
            sub={`of ${compact(r.input.budget, r.input.currency)}`}
            parts={[
              [src.quoted, SEG.quoted],
              [src.listed, SEG.listed],
              [src.estimate, SEG.estimate],
              [r.totals.contingency, SEG.reserve],
            ]}
            aria={`Planned ${m(r.totals.total)} of ${m(r.input.budget)}: quoted ${m(src.quoted)}, listed ${m(src.listed)}, estimated ${m(src.estimate)}, reserve ${m(r.totals.contingency)}`}
          />
          <div>
            <dl className="divide-y divide-line">
              {(
                [
                  ["Quoted by vendors", src.quoted, SEG.quoted],
                  ["Listed prices", src.listed, SEG.listed],
                  ["AI estimates", src.estimate, SEG.estimate],
                  ["Reserve", r.totals.contingency, SEG.reserve],
                ] as const
              ).map(([k, v, c]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt className="flex items-center gap-2 text-ink-2">
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: c }} />
                    {k}
                  </dt>
                  <dd className="flex items-baseline gap-3">
                    <span className="font-semibold tabular-nums">{m(v)}</span>
                    <span className="w-9 text-right text-xs text-ink-3">{r.totals.total > 0 ? Math.round((v / r.totals.total) * 100) : 0}%</span>
                  </dd>
                </div>
              ))}
            </dl>
            <p className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${over ? "bg-critic-soft text-critic" : "bg-validator-soft text-validator"}`}>
              {over ? `${m(-r.totals.remaining)} over budget` : `${m(r.totals.remaining)} unallocated`}
            </p>
          </div>
        </div>
        <div className="mt-5 grid gap-x-6 gap-y-1 border-t border-line pt-4 text-sm text-ink-2 sm:grid-cols-3">
          <p><strong className="text-ink">{backed}%</strong> backed by a quote or listing</p>
          <p><strong className="text-ink">{m(r.totals.total / r.input.guests)}</strong> per guest</p>
          <p><strong className="text-ink">{m(advances)}</strong> due as advances</p>
        </div>
      </Card>

      {/* Checklist progress */}
      <Card id="dash-checklist" title="Checklist" className="col-span-2 lg:col-span-5" action={<button className={linkBtn} onClick={() => go("checklist")}>All items</button>}>
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 44 44" className="size-16 shrink-0 -rotate-90" role="img" aria-label={`${doneCount} of ${items.length} checklist items done`}>
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--color-line)" strokeWidth="5" />
            <circle cx="22" cy="22" r="18" fill="none" stroke="var(--color-validator)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${ring * 113.1} 113.1`} />
          </svg>
          <div>
            <p className="display text-2xl font-semibold tabular-nums">
              {doneCount} <span className="font-sans text-base font-normal text-ink-2">of {items.length} done</span>
            </p>
            {overdue > 0 ? <p className="text-sm font-semibold text-critic">{overdue} overdue</p> : <p className="text-sm text-ink-3">Nothing overdue</p>}
          </div>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {open.slice(0, 4).map((c) => (
            <li key={c.id}>
              <label className="flex cursor-pointer items-start gap-3 py-2.5 text-sm">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[#4fd6c6]" checked={false} onChange={() => toggle(c.id)} />
                <span className="min-w-0 flex-1">
                  <span className="font-semibold">{c.item}</span>
                  <span className={`block text-xs ${c.dueDate < today ? "font-semibold text-critic" : "text-ink-3"}`}>
                    {rel(c.dueDate, today)}, {c.owner}
                  </span>
                </span>
              </label>
            </li>
          ))}
          {open.length === 0 && <li className="py-2 text-sm font-semibold text-validator">Everything is ticked off.</li>}
        </ul>
      </Card>

      {/* Schedule */}
      <Card id="dash-schedule" title="Schedule" className={`col-span-2 ${thirdCol ? "lg:col-span-4" : "lg:col-span-6"}`} action={<button className={linkBtn} onClick={() => go("schedule")}>Full timeline</button>}>
        {fns.length > 0 ? (
          <ol className="space-y-4">
            {Object.entries(byDay).map(([day, list]) => (
              <li key={day} className="grid grid-cols-[3.25rem_1fr] gap-3">
                <span className="text-center leading-tight">
                  <span className="display block text-2xl font-semibold">{day}</span>
                  <span className="block text-[11px] text-ink-3">{dayDate(r, Number(day))}</span>
                </span>
                <span className="flex flex-col gap-1.5 border-l border-line pl-3">
                  {list.map((f) => (
                    <span key={f.name} className="flex items-baseline justify-between gap-3 rounded-xl bg-paper px-3 py-2 text-sm">
                      <span className="font-semibold">{f.name}</span>
                      <span className="shrink-0 tabular-nums text-ink-3">{f.guests} guests</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <ol className="space-y-1.5 text-sm">
            {firstSlots.map((s) => (
              <li key={s.id} className="flex gap-3 rounded-xl bg-paper px-3 py-2">
                <span className="w-24 shrink-0 tabular-nums text-ink-3">
                  {r.input.durationDays > 1 ? `D${s.day} ` : ""}
                  {s.start}–{s.end}
                </span>
                <span className="font-semibold">{s.title}</span>
              </li>
            ))}
          </ol>
        )}
      </Card>

      {/* Vendors */}
      <Card id="dash-vendors" title="Vendors" className={`col-span-2 ${thirdCol ? "lg:col-span-4" : "lg:col-span-6"}`} action={<button className={linkBtn} onClick={() => go("vendors")}>Shortlist</button>}>
        {vendorLines.length === 0 ? (
          <p className="text-sm text-ink-2">No vendor lines in this plan.</p>
        ) : (
          <>
            <p className="text-sm text-ink-2">
              <strong className="text-ink">{quotedN}</strong> of {vendorLines.length} vendor line{vendorLines.length === 1 ? "" : "s"} have a real quote.
            </p>
            <ul className="mt-3 divide-y divide-line">
              {vendorLines.slice(0, 5).map(({ l, cat }) => {
                const chip = PRICING_CHIP[edited.pricing[l.id] ?? "estimate"];
                return (
                  <li key={l.id} className="py-2.5 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 truncate font-semibold">{l.item}</span>
                      <span className="shrink-0 font-semibold tabular-nums">{m(l.amount)}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-xs text-ink-3">{VENDOR_LABEL[cat!]}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${chip.cls}`}>{chip.label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {quotedN < vendorLines.length && (
              <button className="mt-auto self-start rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper transition-transform hover:-translate-y-0.5" onClick={() => go("budget")}>
                Enter quotes you received
              </button>
            )}
          </>
        )}
      </Card>

      {/* Hampers or payments */}
      {hampers.length > 0 ? (
        <Card id="dash-hampers" title="Hampers" className="col-span-2 lg:col-span-4" action={<button className={linkBtn} onClick={() => go("hampers")}>Items</button>}>
          <p className="display text-5xl font-semibold leading-none tabular-nums">{hampers.reduce((s, h) => s + h.quantity, 0).toLocaleString("en-IN")}</p>
          <p className="mt-2 text-ink-2">
            hampers in {hampers.length} kind{hampers.length === 1 ? "" : "s"}, {m(hamperTotal)} in total
          </p>
          <ul className="mt-4 space-y-1.5 text-sm">
            {hampers.slice(0, 3).map((h) => (
              <li key={h.id} className="flex justify-between gap-3 rounded-xl bg-paper px-3 py-2">
                <span className="truncate font-semibold">{h.name}</span>
                <span className="shrink-0 tabular-nums text-ink-3">
                  {h.quantity} × {m(unit(h))}
                </span>
              </li>
            ))}
          </ul>
          <p className={`mt-auto pt-4 text-sm font-semibold ${hampersCovered ? "text-validator" : "text-critic"}`}>
            {hampersCovered ? "Covered by the gift budget" : `Short by ${m(hamperTotal - giftLines)} against the gift budget`}
          </p>
        </Card>
      ) : advances > 0 ? (
        <Card title="Payments" className="col-span-2 lg:col-span-4">
          <div className="grid gap-3">
            <div className="rounded-2xl p-3 ring-1 ring-line">
              <p className="text-sm text-ink-2">Advances at booking</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{m(advances)}</p>
            </div>
            <div className="rounded-2xl p-3 ring-1 ring-line">
              <p className="text-sm text-ink-2">Payable later</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{m(allocated - advances)}</p>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Risks: likelihood × impact */}
      <Card id="dash-risks" title="Top risks" className="col-span-2 lg:col-span-12" action={<button className={linkBtn} onClick={() => go("risks")}>All risks</button>}>
        <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
          <RiskMatrix risks={risks} />
          <ol className="space-y-3">
            {risks.map((k, i) => (
              <li key={k.id} className="flex gap-3 text-sm">
                <span aria-hidden className="display grid size-7 shrink-0 place-items-center rounded-full bg-critic-soft font-semibold text-critic">
                  {i + 1}
                </span>
                <span>
                  <span className="font-semibold">{k.risk}</span>
                  <span className="block text-xs text-ink-3">
                    {k.likelihood} likelihood, {k.impact} impact
                  </span>
                  <span className="mt-1 block text-ink-2">{k.mitigation}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Card>

      {edited.changes.length > 0 && (
        <Card title="Your changes (applied by code)" className="col-span-2 lg:col-span-12">
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {edited.changes.map((c, i) => (
              <li key={i} className="rounded-xl bg-paper px-3 py-2 text-ink-2">
                {c}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/** Compact money for big tiles: ₹20.2L, ₹1.4Cr, ₹85K (INR); $1.2M elsewhere. Exact figures stay in the detail cards. */
function compact(n: number, currency: string): string {
  if (currency === "INR") {
    if (n >= 1e7) return `₹${(n / 1e7).toFixed(n >= 1e8 ? 0 : 1)}Cr`;
    if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)}L`;
    if (n >= 1e3) return `₹${Math.round(n / 1e3)}K`;
    return fmtMoney(n, currency);
  }
  return new Intl.NumberFormat("en", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(n);
}

const ICONS = {
  calendar: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  wallet: "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V7Zm0 0 11-3v3M16 13.5h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  shield: "M12 3l7 3v5.5c0 4.4-3 8.2-7 9.5-4-1.3-7-5.1-7-9.5V6l7-3Zm-3 9 2 2 4-4",
};

/** KPI tile with its own colour and a soft wave at the foot (decorative, cheap: one inline SVG). */
function Kpi({ label, value, sub, color, icon, warn, region, id }: { label: string; value: string; sub: string; color: string; icon: string; warn?: boolean; region?: string; id?: string }) {
  return (
    <section id={id} aria-label={region ?? label} className="relative scroll-mt-28 overflow-hidden rounded-[1.5rem] bg-white p-4 ring-1 ring-line sm:p-5 lg:col-span-3">
      <svg aria-hidden viewBox="0 0 200 60" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-16 w-full">
        <path d="M0,34 C40,18 70,46 110,30 C150,14 175,30 200,22 L200,60 L0,60 Z" fill={color} opacity="0.14" />
        <path d="M0,46 C35,36 80,58 120,44 C160,30 180,44 200,40 L200,60 L0,60 Z" fill={color} opacity="0.12" />
      </svg>
      <div className="relative">
        <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${color}22`, color }}>
          <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={icon} />
          </svg>
        </span>
        <p className="mt-3 text-sm text-ink-2 sm:mt-4">{label}</p>
        <p className="display mt-0.5 text-[1.7rem] font-semibold leading-none tabular-nums sm:text-4xl">{value}</p>
        <p className={`mt-2 text-sm ${warn ? "font-semibold text-critic" : "text-ink-3"}`}>{sub}</p>
      </div>
    </section>
  );
}

/** Ring chart: parts drawn as arcs in order, with a small gap between them; total in the middle. */
function Donut({ parts, total, label, sub, aria }: { parts: [number, string][]; total: number; label: string; sub: string; aria: string }) {
  const R = 48;
  const C = 2 * Math.PI * R;
  const sum = Math.max(total, parts.reduce((s, [v]) => s + v, 0), 1);
  let offset = 0;
  return (
    <div className="relative mx-auto size-52">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img" aria-label={aria}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--color-line)" strokeWidth="13" />
        {parts.map(([v, c], i) => {
          const len = (v / sum) * C;
          const el = len > 0.5 ? <circle key={i} cx="60" cy="60" r={R} fill="none" stroke={c} strokeWidth="13" strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`} strokeDashoffset={-offset} /> : null;
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="display text-3xl font-semibold leading-none">{label}</p>
          <p className="mt-1 text-xs text-ink-3">{sub}</p>
        </div>
      </div>
    </div>
  );
}

/** 3×3 likelihood × impact grid; the top risks sit in their cells as numbered dots (matching the list beside it). */
function RiskMatrix({ risks }: { risks: PlanResult["plan"]["risks"] }) {
  const L = ["low", "medium", "high"] as const;
  // severity = likelihood × impact (1–9): low, watch, act
  const tone = (li: number, im: number) => {
    const sev = (li + 1) * (im + 1);
    return sev >= 6 ? "bg-critic-soft" : sev >= 3 ? "bg-workhorse-soft" : "bg-paper";
  };
  return (
    <div aria-hidden className="w-fit">
      <p className="mb-1 text-[10px] text-ink-3">impact ↑</p>
      <div className="grid grid-cols-[auto_repeat(3,2.5rem)] gap-1 text-[10px] text-ink-3">
        {[2, 1, 0].map((im) => (
          <div key={im} className="contents">
            <span className="self-center pr-1 text-right">{L[im]}</span>
            {[0, 1, 2].map((li) => {
              const here = risks.map((k, i) => ({ k, i })).filter(({ k }) => k.impact === L[im] && k.likelihood === L[li]);
              return (
                <span key={li} className={`grid size-10 place-items-center rounded-lg ${tone(li, im)}`}>
                  {here.length > 0 && <span className="display text-sm font-semibold text-critic">{here.map(({ i }) => i + 1).join(",")}</span>}
                </span>
              );
            })}
          </div>
        ))}
        <span />
        {L.map((l) => (
          <span key={l} className="text-center">
            {l}
          </span>
        ))}
      </div>
      <p className="mt-1 flex justify-between pl-9 text-[10px] text-ink-3">
        <span>likelihood →</span>
      </p>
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
    <section className="flex h-full flex-col rounded-[1.5rem] bg-[linear-gradient(160deg,rgba(91,140,255,.16),rgba(255,95,162,.1))] p-5 ring-1 ring-mastermind/30 sm:p-6" aria-label="What if">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3 className="display text-xl font-semibold">What if…</h3>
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
        <input type="range" className="w-full accent-[#ff8fbf]" min={Math.max(1, Math.round(g0 * 0.25))} max={Math.round(g0 * 2)} value={guests} onChange={(e) => setGuests(Number(e.target.value))} />
      </label>
      <label className="mb-5 mt-4 block text-sm">
        <span className="flex justify-between font-bold">
          Budget <span className="tabular-nums">{m(budget)}</span>
        </span>
        <input type="range" className="w-full accent-[#ff8fbf]" min={Math.round(b0 * 0.5)} max={Math.round(b0 * 2)} step={step} value={budget} onChange={(e) => setBudget(Number(e.target.value))} />
      </label>
      <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-4 text-sm">
        <div>
          <dt className="text-ink-2">Planned</dt>
          <dd className="font-bold tabular-nums">{m(r.totals.total)}</dd>
        </div>
        <div>
          <dt className="text-ink-2">{r.totals.remaining < 0 ? "Over by" : "Left"}</dt>
          <dd className={`font-bold tabular-nums ${r.totals.remaining < 0 ? "text-critic" : ""}`}>{m(Math.abs(r.totals.remaining))}</dd>
        </div>
        <div className="col-span-2 flex items-baseline justify-between gap-2">
          <dt className="text-ink-2">Code checks</dt>
          <dd className={`font-bold ${edited.blocking ? "text-critic" : "text-validator"}`}>{edited.blocking ? `${edited.blocking} blocking` : "Pass"}</dd>
        </div>
      </dl>
    </section>
  );
}
