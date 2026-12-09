"use client";

import { useEffect, useRef, useState } from "react";
import { EventForm, EMPTY_FORM, exampleCollege, exampleWedding, type FormValues } from "@/components/EventForm";
import { AgentFeed, AGENTS, StageStepper } from "@/components/AgentFeed";
import { Results } from "@/components/Results";
import type { OrchestrationEvent, PlanResult } from "@/lib/schemas";
import { todayIST } from "@/lib/today";

type Phase = "idle" | "running" | "done" | "error";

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

  useEffect(() => setToday(todayIST()), []);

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

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="flex -space-x-1.5">
              <span className="size-5 rounded-full border-2 border-white bg-mastermind" />
              <span className="size-5 rounded-full border-2 border-white bg-workhorse-bright" />
              <span className="size-5 rounded-full border-2 border-white bg-critic" />
            </span>
            <span className="display text-lg font-bold">Occasio</span>
            <span className="hidden text-sm text-ink-3 sm:inline">Every occasion. Every detail.</span>
          </div>
          <a href="https://github.com/cracking-bytes/promptwars-occasio" className="text-sm font-bold text-ink-2 hover:text-ink" target="_blank" rel="noreferrer">
            How it works (GitHub)
          </a>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[380px_minmax(0,1fr)] lg:py-10">
        {/* Left: intro + form */}
        <div ref={formRef} className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          <div>
            <h1 className="display text-[2.4rem] font-extrabold leading-[1.02] text-ink sm:text-5xl">Plan an event. Then watch it get argued over.</h1>
            <p className="mt-3 max-w-prose text-[17px] text-ink-2">
              Three AI agents build your schedule, budget and checklist, adapted to your kind of occasion, from a college fest to a three-day wedding. One agent exists only to find mistakes, and code double-checks every number.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_0_var(--color-line)] sm:p-5">
            <EventForm values={form} onChange={setForm} onSubmit={run} onExample={(w) => { setForm(w === "wedding" ? exampleWedding(today) : exampleCollege(today)); setErrors({}); }} busy={phase === "running"} errors={errors} today={today} />
          </div>
        </div>

        {/* Right: workspace */}
        <div ref={workspaceRef} className="min-w-0 scroll-mt-4">
          {phase === "idle" && <Intro />}

          {phase !== "idle" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StageStepper events={events} running={phase === "running"} />
                {phase === "running" && (
                  <button onClick={cancel} className="no-print rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-bold hover:border-critic hover:text-critic">
                    Cancel
                  </button>
                )}
              </div>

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

              {result && phase === "done" && <Results result={result} onEdit={editInputs} />}

              {events.length > 0 && (
                <details open={phase !== "done"} className="group rounded-2xl border border-line bg-paper">
                  <summary className="cursor-pointer list-none rounded-2xl px-4 py-3 font-bold hover:bg-white">
                    <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden>
                      ›
                    </span>
                    {phase === "done" ? `Replay how the agents got here (${events.filter((e) => e.type !== "result").length} steps)` : "Agent activity, live"}
                  </summary>
                  <div className="px-4 pb-4">
                    <AgentFeed events={events} running={phase === "running"} />
                  </div>
                </details>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-sm text-ink-3 sm:px-6">
        Built solo for PromptWars × Syntax Squad. Costs are AI estimates, not quotes. Nothing you enter is stored on our servers.
      </footer>
    </div>
  );
}

function Intro() {
  const trio = [
    { a: AGENTS.mastermind, says: "Breaks your event into tasks, works out what has to happen first, and hands them out." },
    { a: AGENTS.workhorse, says: "Does the work: a timed schedule, an itemised budget with a reserve, and a dated checklist." },
    { a: AGENTS.critic, says: "Hunts for clashes, overspending and anything you'd forget, then sends the work back to be fixed." },
  ];
  return (
    <div className="space-y-6">
      <ol className="space-y-3">
        {trio.map(({ a, says }, i) => (
          <li key={a.name} className={`flex gap-4 rounded-2xl border-l-4 ${a.ring} bg-white p-4`}>
            <span aria-hidden className={`display grid size-11 shrink-0 place-items-center rounded-full ${a.bg} text-lg font-bold text-white`}>
              {a.initial}
            </span>
            <div>
              <p className="display text-xl font-bold">
                <span className="sr-only">Step {i + 1}: </span>
                {a.name}
              </p>
              <p className="text-ink-2">{says}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="rounded-2xl border border-dashed border-validator bg-validator-soft/60 p-4">
        <p className="font-bold text-validator">Backed by code, not just vibes</p>
        <p className="mt-1 text-[15px] text-ink">
          Budget totals, overlapping timings and impossible deadlines are checked by deterministic rules. If a problem survives two rounds of fixes, you&apos;ll see it flagged as unresolved instead of being told everything is fine.
        </p>
      </div>
      <div className="rounded-2xl border border-line bg-white p-4">
        <p className="font-bold">Planning that adapts to the occasion</p>
        <p className="mt-1 text-[15px] text-ink-2">
          Pick a category and Occasio loads a planning profile. An Indian wedding gets function-wise schedules and budgets, family responsibilities, guest stay and travel, ritual preparation and vendor advances. A college fest gets registration, judging and AV. Your own traditions always come first.
        </p>
      </div>
      <p className="text-ink-2">Fill in four details on the left, or load one of the two examples, and the agents start working. Each step appears here as it happens.</p>
    </div>
  );
}
