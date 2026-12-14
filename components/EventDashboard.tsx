"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { getPlan, listPlans, onPlansChange, type SavedPlan, type SavedPlanMeta } from "@/lib/savedPlans";
import { applyEdits } from "@/lib/planEdits";
import { usePlanEdits } from "@/lib/usePlanState";
import { fmtMoney } from "@/lib/validators";
import { todayIST } from "@/lib/today";
import { DashboardPanel } from "./results/DashboardPanel";
import { OccasionIcon } from "./OccasionIcon";
import { Soft, Unfold } from "./Type";

const STATUS: Record<SavedPlanMeta["status"], { label: string; dot: string; text: string }> = {
  validated: { label: "Validated", dot: "bg-validator", text: "text-validator" },
  compromises: { label: "Feasible with compromises", dot: "bg-workhorse-bright", text: "text-workhorse" },
  unresolved: { label: "Unresolved constraints", dot: "bg-critic", text: "text-critic" },
};

const btnPrimary =
  "inline-flex items-center rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-5 py-2.5 font-bold text-[#1a1530] shadow-[0_12px_32px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5";
const btnGhost = "inline-flex items-center rounded-full px-5 py-2.5 font-semibold text-ink ring-1 ring-line transition-colors hover:ring-ink-3";

/** The soonest upcoming event, else the most recently made plan. */
function pickDefault(plans: SavedPlanMeta[], today: string): string | undefined {
  const upcoming = plans.filter((p) => p.date >= today).sort((a, b) => a.date.localeCompare(b.date));
  return (upcoming[0] ?? plans[0])?.id;
}

/** /dashboard: the event dashboard for plans saved in this browser, with a switcher between them. */
export function EventDashboard() {
  const params = useSearchParams();
  const router = useRouter();
  const [plans, setPlans] = useState<SavedPlanMeta[] | null>(null);
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(todayIST());
    const load = () => setPlans(listPlans());
    load();
    return onPlansChange(load);
  }, []);

  if (plans === null) return <div className="mx-auto min-h-[60vh] max-w-7xl px-5 pt-16 sm:px-8" aria-busy="true" />;
  if (plans.length === 0) return <Empty />;

  const wanted = params.get("id");
  const id = plans.some((p) => p.id === wanted) ? wanted! : pickDefault(plans, today)!;
  const select = (next: string) => router.replace(`/dashboard?id=${next}`, { scroll: false });

  return (
    <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-8">
      {plans.length > 1 && (
        <nav aria-label="Your plans" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-1">
          {plans.map((p) => {
            const active = p.id === id;
            return (
              <button
                key={p.id}
                onClick={() => select(p.id)}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 text-sm transition-colors ${active ? "bg-[#f5f1ff] text-[#1a1530]" : "text-ink-2 ring-1 ring-line hover:text-ink hover:ring-ink-3"}`}
              >
                <span className={`grid size-7 place-items-center rounded-full ${active ? "bg-[#1a1530]/10" : "bg-white"}`}>
                  <OccasionIcon id={p.category ?? "custom"} size={15} />
                </span>
                <span className="max-w-[14rem] truncate font-semibold">{p.title}</span>
                <span className={`size-2 rounded-full ${STATUS[p.status].dot}`} aria-label={STATUS[p.status].label} role="img" />
              </button>
            );
          })}
        </nav>
      )}
      <PlanBoard key={id} id={id} />
    </div>
  );
}

function PlanBoard({ id }: { id: string }) {
  const [saved] = useState<SavedPlan | undefined>(() => getPlan(id));
  if (!saved) return null;
  return <Board saved={saved} />;
}

function Board({ saved }: { saved: SavedPlan }) {
  const router = useRouter();
  const base = saved.result;
  const [edits, setEdits] = usePlanEdits(base);
  const today = todayIST();
  const edited = useMemo(() => applyEdits(base, edits, today), [base, edits, today]);
  const r = edited.result;
  const st = STATUS[base.status];
  const open = `/plan?id=${saved.id}`;
  const date = new Date(r.input.eventDate + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <Soft onLoad as="p" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2">
            <span>{date}</span>
            <span aria-hidden className="text-ink-3">/</span>
            <span>{r.input.guests} guests</span>
            {r.input.location && (
              <>
                <span aria-hidden className="text-ink-3">/</span>
                <span>{r.input.location}</span>
              </>
            )}
            <span aria-hidden className="text-ink-3">/</span>
            <span>{fmtMoney(r.input.budget, r.input.currency)} budget</span>
          </Soft>
          <Unfold as="h1" onLoad delay={80} text={saved.title} className="display mt-2 text-[2.6rem] font-semibold leading-[1] sm:text-6xl" />
          <Soft onLoad delay={300} as="p" className={`mt-3 flex items-center gap-2 font-semibold ${st.text}`}>
            <span aria-hidden className={`size-2.5 rounded-full ${st.dot}`} />
            {st.label}
          </Soft>
          {edited.active && <p className="mt-1 text-sm text-ink-3">That verdict is for the plan as generated. Your own changes are re-checked by code below.</p>}
        </div>
        <Soft onLoad delay={350} className="flex shrink-0 flex-wrap gap-2">
          <Link href="/plan" className={btnGhost}>
            Plan another event
          </Link>
          <Link href={open} className={btnPrimary}>
            Open the full plan
          </Link>
        </Soft>
      </header>

      <Soft onLoad delay={450} className="mt-10">
        <DashboardPanel base={base} edited={edited} ctl={{ edits, setEdits, base }} go={(tab) => router.push(`${open}&tab=${tab}`)} />
      </Soft>
    </>
  );
}

function Empty() {
  return (
    <div className="relative mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-5 py-20 text-center sm:px-8">
      <Unfold as="h1" onLoad text="Your dashboard fills in once you plan something" className="display text-[2.6rem] font-semibold leading-[1.02] sm:text-6xl" />
      <Soft onLoad delay={500} as="p" className="mt-6 max-w-[46ch] text-lg text-ink-2">
        Make a plan and it appears here: the countdown, budget, checklist, schedule, risks and vendors, all on one page. Plans stay in this browser; there are no accounts.
      </Soft>
      <Soft onLoad delay={650} className="mt-9 flex flex-wrap justify-center gap-3">
        <Link href="/plan?example=wedding" className={btnGhost}>
          Try the example wedding
        </Link>
        <Link href="/plan" className={btnPrimary}>
          Start planning
        </Link>
      </Soft>
    </div>
  );
}
