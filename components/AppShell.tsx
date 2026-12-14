"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Logo } from "./Logo";
import { MotionToggle } from "./MotionToggle";
import { OccasionIcon } from "./OccasionIcon";
import { useMode } from "@/lib/useMode";
import { listPlans, onPlansChange, removePlan, type SavedPlanMeta } from "@/lib/savedPlans";

const STATUS_DOT: Record<SavedPlanMeta["status"], { c: string; t: string }> = {
  validated: { c: "bg-validator", t: "Validated" },
  compromises: { c: "bg-workhorse-bright", t: "Compromises" },
  unresolved: { c: "bg-critic", t: "Unresolved" },
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [mode] = useMode();
  return (
    <div className="theme-night flex min-h-screen bg-paper">
      {/* desktop sidebar */}
      <aside className="theme-night no-print sticky top-0 hidden h-screen w-72 shrink-0 border-r border-line bg-white lg:block">
        <Suspense>
          <Sidebar />
        </Suspense>
      </aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="theme-night absolute inset-y-0 left-0 w-80 max-w-[85vw] bg-white shadow-2xl">
            <Suspense>
              <Sidebar onNavigate={() => setOpen(false)} />
            </Suspense>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-white/95 px-4 py-2.5 lg:hidden">
          <button className="grid size-9 place-items-center rounded-lg hover:bg-paper" aria-label="Open menu" onClick={() => setOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
              <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <Link href="/" aria-label="Occasio home">
            <Logo size={30} animate={false} />
          </Link>
        </header>
        {mode === "judge" && (
          <div className="no-print border-b border-mastermind/20 bg-mastermind-soft px-4 py-1.5 text-sm text-mastermind sm:px-6">
            <strong>Judge view is on.</strong> Plans show the live agent transcript, code checks, issue ledger and revision history.
          </div>
        )}
        <div id="main" className="flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const [plans, setPlans] = useState<SavedPlanMeta[]>([]);
  const [mode, setMode] = useMode();
  const params = useSearchParams();
  const path = usePathname();
  const activeId = params.get("id");
  useEffect(() => {
    const load = () => setPlans(listPlans());
    load();
    return onPlansChange(load);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Link href="/" onClick={onNavigate}>
          <Logo size={34} tagline />
        </Link>
      </div>
      <div className="px-4">
        <Link
          href="/plan"
          onClick={onNavigate}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-colors ${path === "/plan" && !activeId && !params.get("example") ? "bg-ink text-white" : "bg-ink text-white hover:bg-mastermind"}`}
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          New plan
        </Link>
      </div>

      <nav aria-label="My plans" className="mt-6 min-h-0 flex-1 overflow-y-auto px-3">
        <p className="px-2 pb-2 text-sm font-bold text-ink-3">My plans</p>
        {plans.length === 0 ? (
          <p className="px-2 text-sm text-ink-3">Plans you create are saved here, in this browser only.</p>
        ) : (
          <ul className="space-y-0.5">
            {plans.map((p) => (
              <li key={p.id} className="group relative">
                <Link
                  href={`/plan?id=${p.id}`}
                  onClick={onNavigate}
                  aria-current={activeId === p.id ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-2 py-2 pr-8 ${activeId === p.id ? "bg-mastermind-soft" : "hover:bg-paper"}`}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-paper text-mastermind">
                    <OccasionIcon id={p.category} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{p.title}</span>
                    <span className="flex items-center gap-1.5 text-xs text-ink-3">
                      <span className={`size-1.5 rounded-full ${STATUS_DOT[p.status].c}`} aria-hidden />
                      {STATUS_DOT[p.status].t} · {p.date}
                    </span>
                  </span>
                </Link>
                <button
                  onClick={() => removePlan(p.id)}
                  className="absolute right-1.5 top-1/2 hidden -translate-y-1/2 rounded-md px-1.5 text-ink-3 hover:bg-critic-soft hover:text-critic group-hover:block group-focus-within:block"
                  aria-label={`Remove ${p.title} from this browser`}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <div className="space-y-3 border-t border-line p-4">
        <div>
          <p className="mb-1.5 text-xs font-bold text-ink-3">View</p>
          <div role="radiogroup" aria-label="View mode" className="grid grid-cols-2 rounded-xl border border-line bg-paper p-0.5 text-sm font-bold">
            {(["user", "judge"] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                className={`rounded-lg py-1.5 transition-colors ${mode === m ? (m === "judge" ? "bg-mastermind text-white" : "bg-ink text-white") : "text-ink-2 hover:text-ink"}`}
              >
                {m === "user" ? "User" : "Judge"}
              </button>
            ))}
          </div>
        </div>
        <MotionToggle className="text-ink-2" />
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {[
            ["Home", "/"],
            ["Dashboard", "/dashboard"],
            ["Occasions", "/occasions"],
            ["How it works", "/how-it-works"],
          ].map(([t, h]) => (
            <Link key={h} href={h} onClick={onNavigate} className="text-ink-2 hover:text-ink">
              {t}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
