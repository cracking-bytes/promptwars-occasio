"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Issue, PlanResult } from "@/lib/schemas";
import { fmtMoney, VALIDATOR_CATALOG } from "@/lib/validators";
import { toMarkdown } from "@/lib/exportMarkdown";
import { AGENTS, SeverityTag, SourceTag } from "./AgentFeed";
import { PROFILES } from "@/lib/profiles";

const PALETTE = ["#5b9dff", "#ffb400", "#4fd6c6", "#ff7a8a", "#b18cff", "#7fd47a", "#ff9f5a", "#9aa7c7", "#e879b9", "#3fa9f5"];

const STATUS = {
  validated: { label: "Validated", icon: "✓", cls: "border-validator text-validator", bg: "bg-validator-soft" },
  compromises: { label: "Feasible with compromises", icon: "≈", cls: "border-workhorse-bright text-workhorse", bg: "bg-workhorse-soft" },
  unresolved: { label: "Unresolved constraints", icon: "!", cls: "border-critic text-critic", bg: "bg-critic-soft" },
} as const;

const TABS = [
  { key: "budget", label: "Budget", q: "Can I afford this?" },
  { key: "schedule", label: "Schedule", q: "What happens when?" },
  { key: "checklist", label: "Checklist", q: "What do I prepare?" },
  { key: "risks", label: "Risks", q: "What could go wrong?" },
  { key: "hampers", label: "Hampers", q: "Who gets what?" },
  { key: "audit", label: "Audit", q: "What did the AI check?" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export function Results({ result, onEdit, mode = "judge" }: { result: PlanResult; onEdit: () => void; mode?: "user" | "judge" }) {
  const judge = mode === "judge";
  const tabs = TABS.filter((t) => (judge || t.key !== "audit") && (t.key !== "hampers" || (result.plan.hampers ?? []).length > 0));
  const [tabState, setTab] = useState<TabKey>("budget");
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const tab: TabKey = tabs.some((t) => t.key === tabState) ? tabState : "budget";
  const st = STATUS[result.status];
  const m = (n: number) => fmtMoney(n, result.input.currency);
  const resolved = result.issues.filter((i) => i.status === "resolved").length;
  const unresolved = result.issues.filter((i) => i.status === "unresolved").length;
  const minorOpen = result.issues.filter((i) => i.status === "open").length;
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(result));
      setCopied("ok");
    } catch {
      setCopied("fail");
    }
    setTimeout(() => setCopied(""), 2500);
  };
  const download = () => {
    const blob = new Blob([toMarkdown(result)], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${result.input.eventType.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-plan.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const n = (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
    setTab(tabs[n].key);
    tabRefs.current[n]?.focus();
  };

  return (
    <section aria-label="Your event plan" className="rise-in space-y-5">
      {/* Verdict */}
      <div className={`flex flex-col gap-4 rounded-2xl border ${st.bg} border-line p-5 sm:flex-row sm:items-center`}>
        <div className={`stamp display inline-flex shrink-0 items-center gap-2 self-start rounded-lg border-[3px] ${st.cls} bg-white/70 px-3 py-1.5 text-lg font-extrabold`} role="status">
          <span aria-hidden className="text-xl">{st.icon}</span>
          {st.label}
        </div>
        <div className="text-[15px] text-ink">
          <p>{result.statusReason}</p>
          {unresolved > 0 && (
            <ul className="mt-2 space-y-1">
              {result.issues
                .filter((i) => i.status === "unresolved")
                .map((i) => (
                  <li key={i.id} className="flex flex-wrap items-baseline gap-1.5">
                    <SourceTag source={i.source} />
                    <span className="font-bold">{i.description}</span>
                  </li>
                ))}
            </ul>
          )}
          {unresolved > 0 && judge && (
            <button onClick={() => setTab("audit")} className="no-print mt-2 text-sm font-bold text-critic underline underline-offset-4">
              See evidence and suggested fixes in the Audit tab
            </button>
          )}
        </div>
      </div>

      {judge && (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-mastermind/25 bg-mastermind/15 text-sm sm:grid-cols-5">
          {[
            ["Model calls", String(result.llmCalls)],
            ["Review rounds", String(result.rounds.length)],
            ["Code findings", String(result.rounds.reduce((n, r) => n + r.codeFindings.length, 0))],
            ["AI issues", String(result.rounds.reduce((n, r) => n + r.aiIssues.length, 0))],
            ["Time", `${(result.durationMs / 1000).toFixed(1)}s`],
          ].map(([k, v]) => (
            <div key={k} className="bg-mastermind-soft px-3 py-2">
              <dt className="text-mastermind/80">{k}</dt>
              <dd className="display text-xl font-bold text-mastermind">{v}</dd>
            </div>
          ))}
        </dl>
      )}

      {/* Overview */}
      <div>
        <h2 className="display text-3xl font-bold text-ink">{result.input.eventType}</h2>
        <p className="mt-1 text-ink-2">
          {new Date(result.input.eventDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {result.input.durationDays > 1 ? ` (${result.input.durationDays} days)` : ""}, {result.input.guests} guests{result.input.location ? `, ${result.input.location}` : ""}
          {result.input.category && <span className="ml-2 rounded-full border border-line bg-white px-2 py-0.5 text-xs font-bold text-ink-2">{PROFILES[result.input.category].label} profile</span>}
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4">
          <Metric label="Planned spend" value={m(result.totals.total)} sub={`of ${m(result.input.budget)}`} />
          <Metric label="Unallocated" value={m(result.totals.remaining)} sub={result.totals.remaining < 0 ? "over budget" : `+ ${m(result.totals.contingency)} reserve`} warn={result.totals.remaining < 0} />
          <Metric label="Per guest" value={m(result.totals.total / result.input.guests)} sub="estimated" />
          <Metric label="Issues fixed" value={String(resolved)} sub={unresolved ? `${unresolved} unresolved` : minorOpen ? `${minorOpen} minor notes` : "none left open"} warn={unresolved > 0} />
        </dl>
      </div>

      <div className="no-print flex flex-wrap gap-2">
        <button onClick={copy} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-bold hover:border-ink">
          {copied === "ok" ? "Copied as Markdown" : copied === "fail" ? "Copy blocked — use Download" : "Copy plan"}
        </button>
        <button onClick={download} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-bold hover:border-ink">
          Download .md
        </button>
        <button onClick={() => window.print()} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-bold hover:border-ink">
          Print
        </button>
        <button onClick={onEdit} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-bold hover:border-ink">
          Edit inputs and re-plan
        </button>
      </div>

      {/* Tabs */}
      <div>
        <div role="tablist" aria-label="Plan sections" className="no-print flex gap-1 overflow-x-auto border-b border-line">
          {tabs.map((t, i) => (
            <button
              key={t.key}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`panel-${t.key}`}
              tabIndex={tab === t.key ? 0 : -1}
              onClick={() => setTab(t.key)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`-mb-px shrink-0 border-b-[3px] px-3 py-2 text-left ${tab === t.key ? "border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink"}`}
            >
              <span className="block font-bold">
                {t.label}
                {t.key === "audit" && result.issues.length > 0 && <span className="ml-1 font-normal">({result.issues.length})</span>}
              </span>
              <span className="block text-xs">{t.q}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-5" tabIndex={0}>
          {tab === "budget" && <BudgetPanel r={result} />}
          {tab === "schedule" && <SchedulePanel r={result} />}
          {tab === "checklist" && <ChecklistPanel r={result} />}
          {tab === "risks" && <RisksPanel r={result} />}
          {tab === "hampers" && <HampersPanel r={result} />}
          {tab === "audit" && judge && <AuditPanel r={result} />}
        </div>
      </div>
    </section>
  );
}

function Metric({ label, value, sub, warn }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="bg-white px-4 py-3">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={`display text-2xl font-bold tabular-nums ${warn ? "text-critic" : "text-ink"}`}>{value}</dd>
      <dd className={`text-xs ${warn ? "font-bold text-critic" : "text-ink-3"}`}>{sub}</dd>
    </div>
  );
}

function taskTitle(r: PlanResult, id: string) {
  return r.taskPlan.tasks.find((t) => t.id === id)?.title ?? id;
}

function BudgetPanel({ r }: { r: PlanResult }) {
  const m = (n: number) => fmtMoney(n, r.input.currency);
  const byCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of r.plan.budget.lines) map.set(l.category, (map.get(l.category) ?? 0) + l.amount);
    const rows = [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
    if (r.totals.contingency > 0) rows.push({ name: "Contingency reserve", value: r.totals.contingency });
    return rows;
  }, [r]);
  const colorFor = (i: number, name: string) => (name === "Contingency reserve" ? "#6b7088" : PALETTE[i % PALETTE.length]);
  const pct = Math.min(100, (r.totals.total / r.input.budget) * 100);
  const advances = r.plan.budget.lines.reduce((t, l) => t + (l.advance || 0), 0);
  const allocated = r.totals.allocated;
  const showPay = r.input.trackVendorPayments || advances > 0;

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-1 flex justify-between text-sm">
          <span className="font-bold">
            {m(r.totals.total)} planned of {m(r.input.budget)}
          </span>
          <span className={r.totals.remaining < 0 ? "font-bold text-critic" : "text-ink-2"}>
            {r.totals.remaining < 0 ? `${m(-r.totals.remaining)} over budget` : `${m(r.totals.remaining)} unallocated`}
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-line" role="img" aria-label={`${pct.toFixed(0)} percent of budget planned`}>
          <div className={`h-full ${r.totals.remaining < 0 ? "bg-critic" : "bg-ink"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        <div className="h-56" role="img" aria-label={`Budget split: ${byCat.map((c) => `${c.name} ${m(c.value)}`).join(", ")}`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={byCat} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="95%" paddingAngle={1.5} stroke="var(--color-white)" strokeWidth={2} isAnimationActive={false}>
                {byCat.map((c, i) => (
                  <Cell key={c.name} fill={colorFor(i, c.name)} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => m(Number(v))} contentStyle={{ background: "var(--color-white)", border: "1px solid var(--color-line)", borderRadius: 12, color: "var(--color-ink)" }} itemStyle={{ color: "var(--color-ink)" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="grid min-w-0 content-start gap-1.5 text-sm xl:grid-cols-2">
          {byCat.map((c, i) => (
            <li key={c.name} className="flex items-center gap-2">
              <span aria-hidden className="size-3 shrink-0 rounded-sm" style={{ background: colorFor(i, c.name) }} />
              <span className="min-w-0 flex-1">{c.name}</span>
              <span className="tabular-nums font-bold">{m(c.value)}</span>
              <span className="w-10 text-right tabular-nums text-ink-3">{((c.value / r.input.budget) * 100).toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </div>

      <FunctionBudget r={r} />

      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <caption className="sr-only">Itemised budget</caption>
          <thead className="bg-paper text-left text-ink-2">
            <tr>
              <th className="px-3 py-2">Item</th>
              <th className="px-3 py-2">How it was estimated</th>
              {showPay && <th className="px-3 py-2 text-right">Advance</th>}
              {showPay && <th className="px-3 py-2 text-right">Balance</th>}
              <th className="px-3 py-2 text-right">Estimate</th>
            </tr>
          </thead>
          <tbody>
            {r.plan.budget.lines.map((l) => (
              <tr key={l.id} className="border-t border-line align-top">
                <td className="px-3 py-2">
                  <span className="font-bold">{l.item}</span>
                  <span className="block text-xs text-ink-3">
                    {l.category}
                    {l.function ? ` · ${l.function}` : ""}
                  </span>
                </td>
                <td className="px-3 py-2 text-ink-2">{l.basis}</td>
                {showPay && <td className="px-3 py-2 text-right tabular-nums">{m(l.advance)}</td>}
                {showPay && <td className="px-3 py-2 text-right tabular-nums">{m(l.amount - l.advance)}</td>}
                <td className="px-3 py-2 text-right tabular-nums font-bold">{m(l.amount)}</td>
              </tr>
            ))}
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-bold">Contingency reserve</td>
              <td className="px-3 py-2 text-ink-2">{((r.totals.contingency / r.input.budget) * 100).toFixed(1)}% of budget, held for surprises</td>
              {showPay && <td />}
              {showPay && <td />}
              <td className="px-3 py-2 text-right tabular-nums font-bold">{m(r.totals.contingency)}</td>
            </tr>
            <tr className="border-t-2 border-ink">
              <td className="px-3 py-2 font-bold" colSpan={2}>
                Total
              </td>
              {showPay && <td className="px-3 py-2 text-right tabular-nums font-bold">{m(advances)}</td>}
              {showPay && <td className="px-3 py-2 text-right tabular-nums font-bold">{m(allocated - advances)}</td>}
              <td className="px-3 py-2 text-right tabular-nums font-bold">{m(r.totals.total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {showPay && (
        <p className="text-sm text-ink-2">
          <strong>Vendor payments:</strong> {m(advances)} due as advances at booking, {m(allocated - advances)} outstanding until the event. Balance deadlines are in the Checklist.
        </p>
      )}
      <p className="text-sm text-ink-3">These figures are AI estimates for planning, not vendor quotations. Get quotes before you commit. The totals above are recalculated by code, not by the model.</p>
    </div>
  );
}

function dayDate(r: PlanResult, day: number) {
  const d = new Date(r.input.eventDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + day - 1);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** Function-wise budget: planned spend per function vs the organiser's per-function budget. */
function FunctionBudget({ r }: { r: PlanResult }) {
  const m = (n: number) => fmtMoney(n, r.input.currency);
  const fns = r.input.functions;
  if (!fns.length) return null;
  const norm = (x: string) => x.toLowerCase().trim();
  const rows = fns.map((f) => {
    const spend = r.plan.budget.lines.filter((l) => norm(l.function) === norm(f.name)).reduce((t, l) => t + l.amount, 0);
    return { ...f, spend };
  });
  const shared = r.plan.budget.lines.filter((l) => !fns.some((f) => norm(f.name) === norm(l.function))).reduce((t, l) => t + l.amount, 0);
  return (
    <div>
      <h3 className="display mb-2 text-xl font-bold">By function</h3>
      <div className="overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <caption className="sr-only">Budget by function</caption>
          <thead className="bg-paper text-left text-ink-2">
            <tr>
              <th className="px-3 py-2">Function</th>
              <th className="px-3 py-2">When</th>
              <th className="px-3 py-2 text-right">Guests</th>
              <th className="px-3 py-2 text-right">Planned</th>
              <th className="px-3 py-2 text-right">Your budget</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const over = f.budget !== undefined && f.budget > 0 && f.spend > f.budget + 0.5;
              return (
                <tr key={f.name} className="border-t border-line">
                  <td className="px-3 py-2 font-bold">{f.name}</td>
                  <td className="px-3 py-2 text-ink-2">
                    Day {f.day}, {dayDate(r, f.day)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{f.guests}</td>
                  <td className={`px-3 py-2 text-right tabular-nums font-bold ${over ? "text-critic" : ""}`}>
                    {m(f.spend)}
                    {over && <span className="block text-xs">over budget</span>}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-ink-2">{f.budget ? m(f.budget) : "not set"}</td>
                </tr>
              );
            })}
            <tr className="border-t border-line">
              <td className="px-3 py-2 font-bold" colSpan={3}>
                Shared across functions <span className="font-normal text-ink-3">(stay, travel, photography…)</span>
              </td>
              <td className="px-3 py-2 text-right tabular-nums font-bold">{m(shared)}</td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SchedulePanel({ r }: { r: PlanResult }) {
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

function ChecklistPanel({ r }: { r: PlanResult }) {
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

function HampersPanel({ r }: { r: PlanResult }) {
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

function RisksPanel({ r }: { r: PlanResult }) {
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

function IssueRow({ i, r }: { i: Issue; r: PlanResult }) {
  const status =
    i.status === "resolved"
      ? { t: `Fixed in round ${i.resolvedInRound}`, c: "text-validator" }
      : i.status === "unresolved"
        ? { t: "Unresolved", c: "text-critic" }
        : { t: "Open note", c: "text-ink-2" };
  return (
    <li className="rounded-xl border border-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-bold text-ink-3">{i.id}</span>
        <SourceTag source={i.source} />
        <SeverityTag s={i.severity} />
        <span className="text-ink-2">
          {i.taskId} {taskTitle(r, i.taskId)}
        </span>
        <span className={`ml-auto font-bold ${status.c}`}>
          {i.status === "resolved" ? "✓ " : i.status === "unresolved" ? "! " : ""}
          {status.t}
        </span>
      </div>
      <p className="mt-1 font-bold">{i.description}</p>
      {i.evidence && <p className="text-sm text-ink-2">Evidence: {i.evidence}</p>}
      {i.suggestedFix && <p className="text-sm text-ink-2">Requested fix: {i.suggestedFix}</p>}
    </li>
  );
}

function AuditPanel({ r }: { r: PlanResult }) {
  const order = { unresolved: 0, open: 1, resolved: 2 } as const;
  const sorted = [...r.issues].sort((a, b) => order[a.status] - order[b.status]);
  return (
    <div className="space-y-6">
      <p className="text-[15px] text-ink-2">
        Two kinds of checks ran on this plan. <strong className="text-validator">Code-verified</strong> checks are deterministic rules that give the same answer every time.{" "}
        <strong className="text-critic">AI judgements</strong> come from the Devil&apos;s Advocate agent and cover practicality and completeness, which code can&apos;t prove.
      </p>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Issues raised ({r.issues.length})</h3>
        {sorted.length ? (
          <ul className="space-y-2">
            {sorted.map((i) => (
              <IssueRow key={i.id} i={i} r={r} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Neither the code checks nor Devil&apos;s Advocate raised any issue.</p>
        )}
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Revision history</h3>
        <ol className="space-y-3">
          {r.rounds.map((rd) => (
            <li key={rd.round} className="rounded-xl border border-line bg-white p-3 text-[15px]">
              <p className="font-bold">
                Round {rd.round}: {rd.codeFindings.filter((f) => f.severity !== "minor").length} blocking code finding(s), {rd.aiIssues.length} AI issue(s)
              </p>
              <p className="mt-1 text-ink-2">
                <span className={`font-bold ${AGENTS.critic.text}`}>Devil&apos;s Advocate: </span>
                {rd.criticSummary}
              </p>
              {rd.revisedTasks.length > 0 && (
                <div className="mt-2">
                  <p>
                    <span className={`font-bold ${AGENTS.workhorse.text}`}>Workhorse revised </span>
                    {rd.revisedTasks.map((t) => `${t} ${taskTitle(r, t)}`).join(", ")}
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-ink-2">
                    {rd.changeSummary.map((c, k) => (
                      <li key={k}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Rules the code checks</h3>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {VALIDATOR_CATALOG.map((v) => (
            <li key={v.code} className="flex gap-2">
              <span aria-hidden className="text-validator">
                ✓
              </span>
              <span>
                {v.what}
                {v.kind === "heuristic" && <span className="text-ink-3"> (heuristic warning)</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Mastermind&apos;s task plan</h3>
        <ul className="space-y-1.5 text-[15px]">
          {r.taskPlan.tasks.map((t) => (
            <li key={t.id}>
              <span className="font-bold text-mastermind">{t.id}</span> <span className="font-bold">{t.title}</span>
              {t.dependsOn.length > 0 && <span className="text-ink-3"> (after {t.dependsOn.join(", ")})</span>}
              <span className="block text-sm text-ink-2">{t.description}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-ink-3">
        {r.model} · {r.llmCalls} model calls · {(r.durationMs / 1000).toFixed(0)}s
      </p>
    </div>
  );
}
