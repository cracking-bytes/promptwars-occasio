"use client";

import { useEffect, useRef, useState } from "react";
import { EventForm, EMPTY_FORM, exampleCollege, exampleWedding, type FormValues } from "@/components/EventForm";
import { AgentFeed, AGENTS, StageStepper } from "@/components/AgentFeed";
import dynamic from "next/dynamic";
import { Logo, LogoMark } from "@/components/Logo";
import { Footer } from "@/components/Footer";
import type { OrchestrationEvent, PlanResult } from "@/lib/schemas";
import { todayIST } from "@/lib/today";

// Results (with Recharts) is only needed once a plan exists: keep it out of the initial bundle.
const Results = dynamic(() => import("@/components/Results").then((m) => m.Results), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-white" aria-label="Loading your plan" />,
});

type Phase = "idle" | "running" | "done" | "error";
export type Mode = "user" | "judge";

function validate(v: FormValues, today: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.eventType.trim().length < 2) e.eventType = "Tell us what kind of event it is.";
  if (!v.eventDate) e.eventDate = "Pick a date.";
  else if (v.eventDate < today) e.eventDate = "Pick today or a future date.";
  const b = Number(v.budget);
  if (!v.budget || !Number.isFinite(b) || b <= 0) e.budget = "Enter a budget greater than 0.";
  else if (b > 1e9) e.budget = "That budget is too large for this planner.";
  const g = Number(v.guests);
  if (!v.guests || !Number.isInteger(g) || g < 1) e.guests = "Enter a whole number of guests (1 or more).";
  else if (g > 100000) e.guests = "Up to 100,000 guests are supported.";
  const d = Number(v.durationDays);
  if (!Number.isInteger(d) || d < 1 || d > 7) e.durationDays = "Duration must be 1–7 days.";
  if (v.endTime <= v.startTime) e.endTime = "End time must be after start time.";
  const names = new Set<string>();
  let fnBudget = 0;
  for (const f of v.functions) {
    const fd = Number(f.day);
    if (!f.name.trim()) e.functions = "Give every function a name, or remove empty rows.";
    else if (names.has(f.name.trim().toLowerCase())) e.functions = `"${f.name}" is listed twice.`;
    else if (!Number.isInteger(fd) || fd < 1 || fd > d) e.functions = `"${f.name}" must be on a day between 1 and ${d}.`;
    else if (f.guests && Number(f.guests) > g) e.functions = `"${f.name}" can't have more guests than the total.`;
    names.add(f.name.trim().toLowerCase());
    fnBudget += Number(f.budget) || 0;
  }
  if (fnBudget > b) e.functions = "Function budgets add up to more than the total budget.";
  if (v.outstationGuests && Number(v.outstationGuests) > g) e.outstationGuests = "Can't exceed total guests.";
  return e;
}

export default function Home() {
  const [today, setToday] = useState("2026-12-09");
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [events, setEvents] = useState<OrchestrationEvent[]>([]);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [retryable, setRetryable] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [mode, setModeState] = useState<Mode>("user");
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setToday(todayIST());
    const saved = typeof window !== "undefined" ? localStorage.getItem("occasio-mode") : null;
    const fromUrl = new URLSearchParams(window.location.search).get("view");
    if (fromUrl === "judge" || saved === "judge") setModeState("judge");
  }, []);
  const setMode = (m: Mode) => {
    setModeState(m);
    try {
      localStorage.setItem("occasio-mode", m);
    } catch {
      /* ignore */
    }
  };
  const openJudgeReplay = () => {
    setMode("judge");
    setTimeout(() => feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };

  const run = async () => {
    const errs = validate(form, today);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase("running");
    setEvents([]);
    setResult(null);
    setErrorMsg("");
    setTimeout(() => workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          eventType: form.eventType.trim(),
          eventDate: form.eventDate,
          budget: Number(form.budget),
          guests: Number(form.guests),
          currency: form.currency,
          location: form.location.trim(),
          durationDays: Number(form.durationDays),
          startTime: form.startTime,
          endTime: form.endTime,
          preferences: form.preferences.trim(),
          category: form.category,
          traditions: form.traditions.trim(),
          functions: form.functions.map((f) => ({
            name: f.name.trim(),
            day: Number(f.day),
            guests: Number(f.guests) || Number(form.guests),
            ...(f.budget ? { budget: Number(f.budget) } : {}),
          })),
          outstationGuests: Number(form.outstationGuests) || 0,
          needsTransport: form.needsTransport,
          familyRoles: form.familyRoles.trim(),
          trackVendorPayments: form.trackVendorPayments,
        }),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 400 && Array.isArray(body.fields)) {
          const fe: Record<string, string> = {};
          for (const f of body.fields) fe[f.field.startsWith("functions") ? "functions" : f.field] = f.message;
          setErrors(fe);
        }
        setRetryable(res.status !== 400);
        throw new Error(body.error ?? `Request failed (${res.status}).`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          const ev = JSON.parse(line) as OrchestrationEvent;
          setEvents((p) => [...p, ev]);
          if (ev.type === "result") {
            setResult(ev.result);
            setPhase("done");
            finished = true;
          } else if (ev.type === "error") {
            setErrorMsg(ev.message);
            setRetryable(ev.retryable);
            setPhase("error");
            finished = true;
          }
        }
      }
      if (!finished) throw new Error("The connection closed before the agents finished. Please retry.");
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setErrorMsg((err as Error).message || "Something went wrong.");
      setPhase("error");
    }
  };

  const cancel = () => {
    abortRef.current?.abort();
    setPhase(events.length ? "error" : "idle");
    setErrorMsg("Planning was cancelled. Your inputs are kept, so you can run it again.");
    setRetryable(true);
  };

  const editInputs = () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const judge = mode === "judge";
  const stepCount = events.filter((e) => e.type !== "result").length;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <a href="/" className="rounded-lg" aria-label="Occasio home">
            <Logo size={38} tagline />
          </a>
          <div className="flex items-center gap-3">
            <ModeToggle mode={mode} onChange={setMode} />
            <a href="https://github.com/cracking-bytes/promptwars-occasio" className="hidden text-sm font-bold text-ink-2 hover:text-ink md:inline" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </header>

      {judge && (
        <div className="border-b border-mastermind/20 bg-mastermind-soft">
          <p className="mx-auto max-w-7xl px-4 py-2 text-sm text-mastermind sm:px-6">
            <strong>Judge view.</strong> You&apos;re seeing everything a normal user doesn&apos;t: the live agent transcript, code checks, the issue ledger and revision history.
          </p>
        </div>
      )}

      <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[400px_minmax(0,1fr)] lg:py-10">
        {/* Left: intro + form */}
        <div ref={formRef} className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div>
            <h1 className="display text-[2.4rem] font-extrabold leading-[1.02] text-ink sm:text-5xl">
              {judge ? "Plan an event. Then watch it get argued over." : "Plan any occasion, down to the last detail."}
            </h1>
            <p className="mt-3 max-w-prose text-[17px] text-ink-2">
              {judge
                ? "Three AI agents plan, build and audit the event; deterministic code checks every number; a bounded loop sends problems back until they're fixed or honestly reported."
                : "Tell us four things. Get a timed schedule, a budget that adds up, a checklist and a risk plan, tailored to your kind of event and checked twice before you see it."}
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(26,28,41,.06),0_8px_24px_-12px_rgba(26,28,41,.12)] sm:p-5">
            <EventForm values={form} onChange={setForm} onSubmit={run} onExample={(w) => { setForm(w === "wedding" ? exampleWedding(today) : exampleCollege(today)); setErrors({}); }} busy={phase === "running"} errors={errors} today={today} />
          </div>
        </div>

        {/* Right: workspace */}
        <div ref={workspaceRef} className="min-w-0 scroll-mt-24">
          {phase === "idle" && (judge ? <JudgeGuide onSwitch={() => setMode("user")} /> : <UserIntro />)}

          {phase !== "idle" && (
            <div className="space-y-6">
              {judge ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <StageStepper events={events} running={phase === "running"} />
                  {phase === "running" && (
                    <button onClick={cancel} className="no-print rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-bold hover:border-critic hover:text-critic">
                      Cancel
                    </button>
                  )}
                </div>
              ) : (
                phase === "running" && <UserProgress events={events} onCancel={cancel} />
              )}

              {phase === "error" && (
                <div role="alert" className="rounded-2xl border-2 border-critic bg-critic-soft p-4">
                  <p className="font-bold text-critic">The plan couldn&apos;t be finished.</p>
                  <p className="mt-1 text-ink">{errorMsg}</p>
                  <p className="mt-1 text-sm text-ink-2">No partial or unchecked plan is shown. Your inputs are still in the form.</p>
                  {retryable && (
                    <button onClick={run} className="mt-3 rounded-lg bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-critic">
                      Try again
                    </button>
                  )}
                </div>
              )}

              {result && phase === "done" && (
                <>
                  {!judge && (
                    <div className="no-print flex flex-col items-start gap-3 rounded-2xl border border-mastermind/25 bg-gradient-to-r from-mastermind-soft to-white p-4 sm:flex-row sm:items-center">
                      <LogoMark size={36} animate={false} />
                      <p className="flex-1 text-[15px] text-ink">
                        <strong>Judging this project?</strong> Replay the {stepCount} real backend steps behind this plan: what each agent did, what the code caught, and what got fixed.
                      </p>
                      <button onClick={openJudgeReplay} className="shrink-0 rounded-lg bg-mastermind px-4 py-2 text-sm font-bold text-white hover:bg-ink">
                        Open Judge view
                      </button>
                    </div>
                  )}
                  <Results result={result} onEdit={editInputs} mode={mode} />
                </>
              )}

              {judge && events.length > 0 && (
                <div ref={feedRef} className="scroll-mt-24">
                  <details open className="group rounded-2xl border border-line bg-paper">
                    <summary className="cursor-pointer list-none rounded-2xl px-4 py-3 font-bold hover:bg-white">
                      <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden>
                        ›
                      </span>
                      {phase === "done" ? `Agent transcript: ${stepCount} real backend events` : "Agent activity, live"}
                    </summary>
                    <div className="px-4 pb-4">
                      <AgentFeed events={events} running={phase === "running"} />
                    </div>
                  </details>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="radiogroup" aria-label="View mode" className="flex rounded-full border border-line bg-paper p-0.5 text-sm font-bold">
      {(["user", "judge"] as const).map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => onChange(m)}
          className={`rounded-full px-3 py-1.5 transition-colors ${mode === m ? (m === "judge" ? "bg-mastermind text-white" : "bg-ink text-white") : "text-ink-2 hover:text-ink"}`}
          title={m === "judge" ? "See the agents, code checks and revisions behind each plan" : "Plan an event as a regular user"}
        >
          {m === "user" ? "User" : "Judge"}
          <span className="hidden sm:inline">{m === "user" ? " view" : " view"}</span>
        </button>
      ))}
    </div>
  );
}

/** User-facing progress: real events, translated into plain language. No transcript, no fake ETA. */
function UserProgress({ events, onCancel }: { events: OrchestrationEvent[]; onCancel: () => void }) {
  const stages = new Set(events.filter((e) => e.type === "stage").map((e) => (e as { stage: string }).stage));
  const found = events
    .filter((e) => e.type === "findings" || e.type === "review")
    .reduce((n, e) => n + (e.type === "findings" ? e.findings.filter((f) => f.severity !== "minor").length : e.type === "review" ? e.issues.length : 0), 0);
  const revisions = events.filter((e) => e.type === "revision").length;
  const tasks = events.find((e) => e.type === "tasks") as { tasks: unknown[] } | undefined;
  const steps = [
    { key: "plan", label: "Understanding your occasion", done: stages.has("execute"), note: tasks ? `${tasks.tasks.length} planning tasks set` : "" },
    { key: "execute", label: "Drafting your schedule, budget and checklist", done: stages.has("check"), note: "" },
    { key: "check", label: "Checking every number and timing", done: stages.has("revise") || stages.has("final") || events.filter((e) => e.type === "review").length > 0, note: found ? `${found} things to improve so far` : "" },
    { key: "revise", label: "Fixing what we found", done: stages.has("final"), note: revisions ? `${revisions} round${revisions > 1 ? "s" : ""} of fixes` : "only if needed" },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <div className="rise-in rounded-2xl border border-line bg-white p-5 shadow-[0_8px_24px_-12px_rgba(26,28,41,.18)]" aria-live="polite">
      <div className="flex items-center gap-4">
        <span className="relative">
          <LogoMark size={52} />
        </span>
        <div className="flex-1">
          <p className="display text-2xl font-bold">Planning your event…</p>
          <p className="text-ink-2">Usually under a minute. Each step below updates as it actually happens.</p>
        </div>
        <button onClick={onCancel} className="rounded-lg border border-line px-3 py-1.5 text-sm font-bold hover:border-critic hover:text-critic">
          Cancel
        </button>
      </div>
      <ol className="mt-5 space-y-3">
        {steps.map((s, i) => {
          const active = i === current;
          return (
            <li key={s.key} className="flex items-center gap-3">
              <span
                aria-hidden
                className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${s.done ? "bg-validator text-white" : active ? "border-2 border-ink text-ink" : "border border-line text-ink-3"}`}
              >
                {s.done ? "✓" : active ? <span className="pulse-dot">●</span> : i + 1}
              </span>
              <span className={`flex-1 ${s.done ? "text-ink" : active ? "font-bold text-ink" : "text-ink-3"}`}>
                {s.label}
                <span className="sr-only">{s.done ? " (done)" : active ? " (in progress)" : ""}</span>
              </span>
              {s.note && <span className="text-sm text-ink-3">{s.note}</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function UserIntro() {
  const occasions = [
    { t: "Weddings", d: "Functions across days, family roles, guest stay and travel, vendor advances" },
    { t: "College fests and workshops", d: "Registration, judging, AV, volunteers and sessions" },
    { t: "Birthdays and celebrations", d: "The big moment, food, decor and return gifts" },
    { t: "Corporate and community", d: "Agendas, permissions, crowd flow and contingencies" },
  ];
  const promises = [
    { t: "Adds up, always", d: "Every total, reserve and deadline is recalculated by code, not guessed." },
    { t: "Checked before you see it", d: "A dedicated reviewer looks for clashes, overspending and forgotten items, and gets them fixed." },
    { t: "Honest about trade-offs", d: "If something can't be solved within your budget, we tell you plainly." },
  ];
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <LogoMark size={120} />
          <div>
            <p className="display text-3xl font-extrabold leading-tight sm:text-4xl">Every occasion. Every detail.</p>
            <p className="mt-2 max-w-md text-ink-2">From a 30-guest birthday to a 3-day wedding with five functions, Occasio plans around what your occasion actually needs.</p>
          </div>
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {occasions.map((o) => (
          <li key={o.t} className="rounded-2xl border border-line bg-white p-4">
            <p className="display text-lg font-bold">{o.t}</p>
            <p className="mt-0.5 text-[15px] text-ink-2">{o.d}</p>
          </li>
        ))}
      </ul>
      <ul className="space-y-3">
        {promises.map((p) => (
          <li key={p.t} className="flex gap-3">
            <span aria-hidden className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-validator text-xs font-bold text-white">
              ✓
            </span>
            <span>
              <span className="font-bold">{p.t}.</span> <span className="text-ink-2">{p.d}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function JudgeGuide({ onSwitch }: { onSwitch: () => void }) {
  const trio = [
    { a: AGENTS.mastermind, says: "Breaks the event into 5–9 dependency-ordered tasks using the selected Event Intelligence Profile." },
    { a: AGENTS.workhorse, says: "Executes the tasks into a structured plan, every item tagged with its task and function." },
    { a: AGENTS.critic, says: "Audits against your inputs and the profile, receiving the code findings as facts it can't dispute." },
    { a: AGENTS.validator, says: "15 deterministic rules: arithmetic, overlaps, deadlines, per-function days and budgets, advances, prohibited items." },
  ];
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-mastermind/25 bg-white p-6">
        <p className="display text-2xl font-extrabold">How to evaluate Occasio in 2 minutes</p>
        <ol className="mt-4 space-y-3 text-[15px]">
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">1</span>
            <span>
              <strong>Experience it as a user.</strong> Switch to{" "}
              <button onClick={onSwitch} className="font-bold text-mastermind underline underline-offset-4">
                User view
              </button>
              , load the Indian wedding example and plan it. You&apos;ll see only what an organiser sees.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">2</span>
            <span>
              <strong>Open Judge view on the same result.</strong> The full transcript of real backend events replays: tasks assigned, code findings, critic issues, targeted revisions.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">3</span>
            <span>
              <strong>Check the Audit tab.</strong> Every issue is labelled code-verified or AI judgement, with evidence, the fix requested and the round it was resolved. The verdict is computed in code.
            </span>
          </li>
        </ol>
        <p className="mt-4 text-sm text-ink-3">Or stay here and run a plan to watch the agents live.</p>
      </div>
      <ol className="space-y-3">
        {trio.map(({ a, says }) => (
          <li key={a.name} className={`flex gap-4 rounded-2xl border-l-4 ${a.ring} bg-white p-4`}>
            <span aria-hidden className={`display grid size-11 shrink-0 place-items-center rounded-full ${a.bg} text-lg font-bold text-white`}>
              {a.initial}
            </span>
            <div>
              <p className="display text-xl font-bold">{a.name}</p>
              <p className="text-ink-2">{says}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="rounded-2xl border border-dashed border-validator bg-validator-soft/60 p-4 text-[15px]">
        <p className="font-bold text-validator">The loop, bounded and honest</p>
        <p className="mt-1 text-ink">
          Issues go into a ledger. Workhorse revises only the flagged tasks plus their dependents, then the whole plan is re-validated, with at most 2 rounds and at most 7 model calls. Anything still open is reported as <em>Unresolved constraints</em>, never hidden.
        </p>
      </div>
    </div>
  );
}
