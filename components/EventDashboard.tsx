"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  getPlan,
  listPlans,
  onPlansChange,
  type SavedPlan,
  type SavedPlanMeta,
} from "@/lib/savedPlans";
import { applyEdits } from "@/lib/planEdits";
import { usePlanEdits } from "@/lib/usePlanState";
import { fmtMoney } from "@/lib/validators";
import { todayIST } from "@/lib/today";
import { DashboardPanel } from "./results/DashboardPanel";
import { OccasionIcon } from "./OccasionIcon";
import { LogoMark } from "./Logo";
import { FestiveScene } from "./FestiveScene";
import { Soft, Unfold } from "./Type";

const STATUS: Record<
  SavedPlanMeta["status"],
  { label: string; dot: string; text: string }
> = {
  validated: {
    label: "Validated",
    dot: "bg-validator",
    text: "text-validator",
  },
  compromises: {
    label: "Feasible with compromises",
    dot: "bg-workhorse-bright",
    text: "text-workhorse",
  },
  unresolved: {
    label: "Unresolved constraints",
    dot: "bg-critic",
    text: "text-critic",
  },
};

const btnPrimary =
  "inline-flex items-center rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-5 py-2.5 font-bold text-[#1a1530] shadow-[0_12px_32px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5";
const btnGhost =
  "inline-flex items-center rounded-full px-5 py-2.5 font-semibold text-ink ring-1 ring-line transition-colors hover:ring-ink-3";

/** The soonest upcoming event, else the most recently made plan. */
function pickDefault(
  plans: SavedPlanMeta[],
  today: string,
): string | undefined {
  const upcoming = plans
    .filter((p) => p.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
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

  if (plans === null)
    return (
      <div
        className="mx-auto min-h-[60vh] max-w-7xl px-5 pt-16 sm:px-8"
        aria-busy="true"
      />
    );
  if (plans.length === 0) return <Empty />;

  const wanted = params.get("id");
  const id = plans.some((p) => p.id === wanted)
    ? wanted!
    : pickDefault(plans, today)!;
  const select = (next: string) =>
    router.replace(`/dashboard?id=${next}`, { scroll: false });

  return (
    <div className="relative -mt-[76px]">
      <FestiveScene className="absolute inset-x-0 top-0 h-[480px] sm:h-[680px]" />
      <div className="relative mx-auto max-w-[90rem] px-3 pb-10 pt-[190px] sm:px-6 sm:pt-[330px]">
        <div className="grid overflow-clip rounded-[2rem] bg-[#100d26]/95 shadow-[0_50px_120px_-40px_rgba(0,0,0,.9)] ring-1 ring-[#ffffff1f] lg:grid-cols-[16.5rem_minmax(0,1fr)]">
          <Sidebar plans={plans} id={id} select={select} />
          <div className="min-w-0 p-4 sm:p-8">
            <PlanBoard key={id} id={id} />
          </div>
        </div>
        <Tagline />
      </div>
    </div>
  );
}

const SECTIONS = [
  [
    "dash-overview",
    "Overview",
    "M4 13h6V4H4v9Zm10 7h6V11h-6v9ZM4 20h6v-4H4v4Zm10-13h6V4h-6v3Z",
  ],
  [
    "dash-budget",
    "Budget",
    "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1V7Zm0 0 11-3v3",
  ],
  [
    "dash-checklist",
    "Checklist",
    "M9 6h11M9 12h11M9 18h11M4.5 6l1 1 1.5-2M4.5 12l1 1 1.5-2M4.5 18l1 1 1.5-2",
  ],
  [
    "dash-schedule",
    "Schedule",
    "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  ],
  [
    "dash-vendors",
    "Vendors",
    "M3 9l1.5-5h15L21 9M4 9v11h16V9M3 9h18M9 20v-6h6v6",
  ],
  [
    "dash-risks",
    "Risks",
    "M12 9v4M12 17h.01M10.3 4.3 2.6 18a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z",
  ],
] as const;

/** Inside the frame: your saved plans, then jump links to each part of the dashboard. */
function Sidebar({
  plans,
  id,
  select,
}: {
  plans: SavedPlanMeta[];
  id: string;
  select: (id: string) => void;
}) {
  return (
    <aside className="border-b border-[#ffffff14] bg-[#0c0a1f]/70 p-4 sm:p-5 lg:border-b-0 lg:border-r">
      <div className="lg:sticky lg:top-24">
        <div className="flex items-center gap-3 px-1">
          <LogoMark size={36} />
          <div>
            <p className="display text-lg font-semibold leading-tight">
              Event dashboard
            </p>
            <p className="text-xs text-ink-3">Saved in this browser</p>
          </div>
        </div>

        <nav aria-label="Your plans" className="mt-6">
          <p className="px-2 pb-2 text-xs font-semibold text-ink-3">
            Your plans
          </p>
          <ul className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
            {plans.map((p) => {
              const active = p.id === id;
              return (
                <li key={p.id} className="shrink-0 lg:shrink">
                  <button
                    onClick={() => select(p.id)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full max-w-[16rem] items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors lg:max-w-none ${active ? "bg-[linear-gradient(100deg,#ffd9a8,#ffb3c8)] text-[#1a1530]" : "text-ink-2 hover:bg-[#ffffff0d] hover:text-ink"}`}
                  >
                    <OccasionIcon id={p.category ?? "custom"} size={18} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {p.title}
                      </span>
                      <span
                        className={`block text-xs ${active ? "text-[#1a1530]/70" : "text-ink-3"}`}
                      >
                        {p.date}
                      </span>
                    </span>
                    <span
                      className={`size-2 shrink-0 rounded-full ${STATUS[p.status].dot}`}
                      aria-label={STATUS[p.status].label}
                      role="img"
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <nav aria-label="On this page" className="mt-6 hidden lg:block">
          <p className="px-2 pb-2 text-xs font-semibold text-ink-3">
            On this page
          </p>
          <ul className="space-y-0.5">
            {SECTIONS.map(([href, label, icon]) => (
              <li key={href}>
                <a
                  href={`#${href}`}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm text-ink-2 transition-colors hover:bg-[#ffffff0d] hover:text-ink"
                >
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    className="size-[18px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d={icon} />
                  </svg>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href="/plan"
          className="mt-6 hidden items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink ring-1 ring-[#ffffff26] transition-colors hover:bg-[#ffffff0d] lg:flex"
        >
          <span aria-hidden>+</span> New plan
        </Link>
      </div>
    </aside>
  );
}

/** Closing line under the frame, like the end of an invitation card. */
function Tagline() {
  return (
    <div
      className="mx-auto mt-8 flex max-w-xl items-center gap-4 px-4"
      aria-hidden
    >
      <span className="h-px flex-1 bg-[linear-gradient(90deg,transparent,#ffd9a8)]" />
      <span className="display whitespace-nowrap text-xl text-[#ffd9a8] sm:text-2xl">
        Every occasion. Every detail.
      </span>
      <span className="h-px flex-1 bg-[linear-gradient(90deg,#ffd9a8,transparent)]" />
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
  const edited = useMemo(
    () => applyEdits(base, edits, today),
    [base, edits, today],
  );
  const r = edited.result;
  const st = STATUS[base.status];
  const open = `/plan?id=${saved.id}`;
  const date = new Date(r.input.eventDate + "T00:00:00Z").toLocaleDateString(
    "en-IN",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
  );

  return (
    <>
      <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <Soft
            onLoad
            as="p"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2"
          >
            <span>{date}</span>
            <span aria-hidden className="text-ink-3">
              /
            </span>
            <span>{r.input.guests} guests</span>
            {r.input.location && (
              <>
                <span aria-hidden className="text-ink-3">
                  /
                </span>
                <span>{r.input.location}</span>
              </>
            )}
            <span aria-hidden className="text-ink-3">
              /
            </span>
            <span>{fmtMoney(r.input.budget, r.input.currency)} budget</span>
          </Soft>
          <Unfold
            as="h1"
            onLoad
            delay={80}
            text={saved.title}
            className="display mt-2 text-[2.1rem] font-semibold leading-[1] sm:text-6xl"
          />
          <Soft
            onLoad
            delay={300}
            as="p"
            className={`mt-3 flex items-center gap-2 font-semibold ${st.text}`}
          >
            <span aria-hidden className={`size-2.5 rounded-full ${st.dot}`} />
            {st.label}
          </Soft>
          {edited.active && (
            <p className="mt-1 text-sm text-ink-3">
              That verdict is for the plan as generated. Your own changes are
              re-checked by code below.
            </p>
          )}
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
        <DashboardPanel
          base={base}
          edited={edited}
          ctl={{ edits, setEdits, base }}
          go={(tab) => router.push(`${open}&tab=${tab}`)}
        />
      </Soft>
    </>
  );
}

function Empty() {
  return (
    <div className="relative -mt-[76px]">
      <FestiveScene className="absolute inset-x-0 top-0 h-[620px]" />
      <div className="relative mx-auto flex min-h-[86vh] max-w-3xl flex-col items-center justify-center px-5 pb-20 pt-40 text-center sm:px-8">
        <Unfold
          as="h1"
          onLoad
          text="Your dashboard fills in once you plan something"
          className="display text-[2.6rem] font-semibold leading-[1.02] sm:text-6xl"
        />
        <Soft
          onLoad
          delay={500}
          as="p"
          className="mt-6 max-w-[46ch] text-lg text-ink-2"
        >
          Make a plan and it appears here: the countdown, budget, checklist,
          schedule, risks and vendors, all on one page. Plans stay in this
          browser; there are no accounts.
        </Soft>
        <Soft
          onLoad
          delay={650}
          className="mt-9 flex flex-wrap justify-center gap-3"
        >
          <Link href="/plan?example=wedding" className={btnGhost}>
            Try the example wedding
          </Link>
          <Link href="/plan" className={btnPrimary}>
            Start planning
          </Link>
        </Soft>
      </div>
    </div>
  );
}
