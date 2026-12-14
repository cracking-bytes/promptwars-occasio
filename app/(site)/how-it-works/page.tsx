import type { Metadata } from "next";
import Link from "next/link";
import { VALIDATOR_CATALOG } from "@/lib/validators";
import { Soft, Unfold } from "@/components/Type";

export const metadata: Metadata = { title: "How it works | Occasio", description: "Three AI planners, deterministic checks and an honest verdict on every plan." };

/** The real pipeline, in order (so it's numbered). Colours match each agent across the site. */
const STEPS = [
  { c: "#f5f1ff", who: "You", t: "You describe the occasion", d: "Four essentials (what, when, how many, how much) plus anything specific: functions, traditions, who handles what." },
  { c: "#5b8cff", who: "Mastermind", t: "Mastermind breaks it down", d: "Loads the planning profile for your occasion and turns it into 5–9 tasks, ordered so that budget comes after venue and the checklist comes last." },
  { c: "#ffd9a8", who: "Workhorse", t: "Workhorse builds the plan", d: "Completes every task: timed schedule, itemised budget with a reserve, dated checklist, risks and assumptions. Every item is tagged to the task it serves." },
  { c: "#4fd6c6", who: "Code checks", t: "Code checks every number", d: "Deterministic rules recalculate totals and look for overlaps, impossible deadlines and over-budget functions. Same input, same answer, every time." },
  { c: "#ff5fa2", who: "Devil's Advocate", t: "Devil's Advocate pushes back", d: "An independent reviewer checks what code can't: is the food enough, is anything essential missing, are the timings realistic? Code findings reach it as facts it can't dispute." },
  { c: "#b9a8ff", who: "Correction loop", t: "Fixes, then checks again", d: "Only the tasks with problems, and the tasks that depend on them, are rewritten. Then the whole plan is checked again. At most two rounds." },
];

const btnPrimary =
  "inline-flex items-center rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-6 py-3 font-bold text-[#1a1530] shadow-[0_12px_32px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5";
const btnGhost = "inline-flex items-center rounded-full px-6 py-3 font-semibold text-ink ring-1 ring-[#ffffff33] transition-colors hover:ring-[#ffffff66]";

export default function HowItWorks() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[30rem] bg-[radial-gradient(55%_80%_at_80%_0%,rgba(255,95,162,.16),transparent_70%),radial-gradient(45%_70%_at_5%_10%,rgba(91,140,255,.16),transparent_70%)]" />

      <section className="relative mx-auto max-w-7xl px-5 pb-12 pt-16 sm:px-8 lg:pt-24">
        <Unfold as="h1" onLoad text="A plan that argues with itself, so you don't have to" className="display max-w-5xl text-[2.8rem] font-semibold leading-[0.98] tracking-[-0.02em] sm:text-7xl" />
        <Soft onLoad delay={600} as="p" className="mt-7 max-w-[52ch] text-lg leading-relaxed text-ink-2 sm:text-xl">
          Most AI tools write one draft and hope for the best. Occasio builds, checks, challenges and fixes, and tells you honestly how it went.
        </Soft>
      </section>

      <section className="relative mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <ol className="border-t border-[#ffffff1f]">
          {STEPS.map((s, i) => (
            <Soft as="li" key={s.t} delay={60} className="grid gap-x-10 gap-y-2 border-b border-[#ffffff1f] py-8 sm:grid-cols-[7rem_1fr] lg:grid-cols-[7rem_22rem_1fr] lg:items-baseline">
              <span className="display text-6xl font-light leading-none sm:text-7xl" style={{ color: s.c }} aria-hidden>
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-semibold" style={{ color: s.c }}>
                  {s.who}
                </p>
                <h2 className="display mt-1 text-2xl font-semibold leading-tight sm:text-3xl">{s.t}</h2>
              </div>
              <p className="max-w-[56ch] text-[17px] leading-relaxed text-ink-2 sm:col-start-2 lg:col-start-3">{s.d}</p>
            </Soft>
          ))}
        </ol>
      </section>

      <section className="relative mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 lg:grid-cols-[1.15fr_1fr]">
        <Soft className="rounded-[1.75rem] bg-[#14112d] p-7 ring-1 ring-[#ffffff1a] sm:p-10">
          <Unfold text="What code checks" className="display text-4xl font-semibold sm:text-5xl" />
          <p className="mt-3 max-w-[52ch] text-ink-2">Objective rules only. Anything that needs judgement is left to the reviewer and labelled as an AI judgement.</p>
          <ul className="mt-7 divide-y divide-[#ffffff14]">
            {VALIDATOR_CATALOG.map((v) => (
              <li key={v.code} className="flex gap-3 py-2.5">
                <span aria-hidden className="mt-0.5 text-[#4fd6c6]">
                  ✓
                </span>
                <span>
                  {v.what}
                  {v.kind === "heuristic" && <span className="text-ink-3"> (a warning sign, not proof)</span>}
                </span>
              </li>
            ))}
          </ul>
        </Soft>

        <div className="flex flex-col gap-6">
          <Soft delay={100} className="relative overflow-hidden rounded-[1.75rem] bg-[linear-gradient(140deg,#2a1240,#1a1538_55%,#121a3d)] p-7 ring-1 ring-[#ffffff1a] sm:p-10">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#ff5fa2]/20 blur-3xl" />
            <Unfold text="Honest by design" className="display relative text-4xl font-semibold sm:text-5xl" />
            <ul className="relative mt-6 space-y-4 text-ink-2">
              {[
                ["The verdict comes from code.", "No AI gets to declare a plan \"approved\"."],
                ["Unsolved means unsolved.", "If something survives two rounds of fixes, it's named in red."],
                ["Prices say where they're from.", "Published listings link to their source; everything else is marked as an AI estimate."],
                ["Nothing is staged.", "The progress you see is the real work happening."],
              ].map(([t, d]) => (
                <li key={t} className="border-l-2 border-[#ffd9a8] pl-4">
                  <strong className="display block text-lg font-semibold text-ink">{t}</strong>
                  {d}
                </li>
              ))}
            </ul>
          </Soft>

          <Soft delay={180} className="rounded-[1.75rem] bg-[#14112d] p-7 ring-1 ring-[#ffffff1a] sm:p-10">
            <Unfold text="See it for yourself" className="display text-3xl font-semibold sm:text-4xl" />
            <p className="mt-3 text-ink-2">Switch to Judge view to watch every step live: tasks assigned, problems found, fixes made, and the full audit trail.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/plan" className={btnGhost}>
                Plan as a user
              </Link>
              <Link href="/plan?view=judge&example=wedding" className={btnPrimary}>
                Open Judge view
              </Link>
            </div>
          </Soft>
        </div>
      </section>
    </main>
  );
}
