import type { Metadata } from "next";
import Link from "next/link";
import { VALIDATOR_CATALOG } from "@/lib/validators";

export const metadata: Metadata = { title: "How it works | Occasio", description: "Three AI planners, deterministic checks and an honest verdict on every plan." };

const STEPS = [
  { c: "bg-ink", n: "1", t: "You describe the occasion", d: "Four essentials (what, when, how many, how much) plus anything specific: functions, traditions, who handles what." },
  { c: "bg-mastermind", n: "M", t: "Mastermind breaks it down", d: "Loads the planning profile for your occasion and turns it into 5–9 tasks, ordered so that budget comes after venue and the checklist comes last." },
  { c: "bg-workhorse-bright", n: "W", t: "Workhorse builds the plan", d: "Completes every task: timed schedule, itemised budget with a reserve, dated checklist, risks and assumptions. Every item is tagged to the task it serves." },
  { c: "bg-validator", n: "✓", t: "Code checks every number", d: "Deterministic rules recalculate totals and look for overlaps, impossible deadlines and over-budget functions. Same input, same answer, every time." },
  { c: "bg-critic", n: "D", t: "Devil's Advocate pushes back", d: "An independent reviewer checks what code can't: is the food enough, is anything essential missing, are the timings realistic? Code findings reach it as facts it can't dispute." },
  { c: "bg-ink", n: "↻", t: "Fixes, then checks again", d: "Only the tasks with problems, and the tasks that depend on them, are rewritten. Then the whole plan is checked again. At most two rounds." },
];

export default function HowItWorks() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-3xl">
        <h1 className="display text-4xl font-extrabold tracking-tight sm:text-6xl">A plan that argues with itself, so you don&apos;t have to</h1>
        <p className="mt-4 text-lg text-ink-2 sm:text-xl">Most AI tools write one draft and hope for the best. Occasio builds, checks, challenges and fixes, and tells you honestly how it went.</p>
      </div>

      <ol className="relative mt-12 space-y-4 before:absolute before:bottom-6 before:left-[1.35rem] before:top-6 before:w-0.5 before:bg-line">
        {STEPS.map((s) => (
          <li key={s.t} className="relative flex gap-5">
            <span className={`display relative z-10 grid size-11 shrink-0 place-items-center rounded-full ${s.c} text-lg font-bold text-white ring-4 ring-paper`}>{s.n}</span>
            <div className="flex-1 rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6">
              <h2 className="display text-2xl font-bold">{s.t}</h2>
              <p className="mt-1 max-w-3xl text-ink-2">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-16 grid gap-8 lg:grid-cols-2">
        <div className="rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8">
          <h2 className="display text-3xl font-extrabold">What code checks</h2>
          <p className="mt-2 text-ink-2">Objective rules only. Anything that needs judgement is left to the reviewer and labelled as an AI judgement.</p>
          <ul className="mt-5 space-y-2.5">
            {VALIDATOR_CATALOG.map((v) => (
              <li key={v.code} className="flex gap-3">
                <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-validator text-xs font-bold text-white">
                  ✓
                </span>
                <span>
                  {v.what}
                  {v.kind === "heuristic" && <span className="text-ink-3"> (a warning sign, not proof)</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <div className="theme-day rounded-3xl bg-[linear-gradient(135deg,#231d52,#1a1738)] p-6 text-white ring-1 ring-white/10 sm:p-8">
            <h2 className="display text-3xl font-extrabold">Honest by design</h2>
            <ul className="mt-4 space-y-3 text-white/80">
              <li>
                <strong className="text-white">The verdict comes from code.</strong> No AI gets to declare a plan &quot;approved&quot;.
              </li>
              <li>
                <strong className="text-white">Unsolved means unsolved.</strong> If something survives two rounds of fixes, it&apos;s named in red.
              </li>
              <li>
                <strong className="text-white">Estimates say so.</strong> Every cost shows how it was worked out.
              </li>
              <li>
                <strong className="text-white">Nothing is staged.</strong> The progress you see is the real work happening.
              </li>
            </ul>
          </div>
          <div className="rounded-3xl bg-mastermind-soft p-6 ring-1 ring-mastermind/20 sm:p-8">
            <h2 className="display text-2xl font-extrabold text-mastermind">See it for yourself</h2>
            <p className="mt-2 text-ink">Switch to Judge view to watch every step live: tasks assigned, problems found, fixes made, and the full audit trail.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/plan?view=judge&example=wedding" className="rounded-full bg-mastermind px-5 py-2.5 font-bold text-white hover:bg-ink">
                Open Judge view
              </Link>
              <Link href="/plan" className="rounded-full border border-mastermind/30 bg-white px-5 py-2.5 font-bold text-mastermind hover:border-mastermind">
                Plan as a user
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
