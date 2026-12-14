"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { PlanWizard } from "@/components/PlanWizard";
import { AgentFeed, StageStepper } from "@/components/AgentFeed";
import { UserProgress } from "@/components/plan/UserProgress";
import { JudgeGuide } from "@/components/plan/JudgeGuide";
import { funnyError } from "@/lib/funnyError";
import { LogoMark } from "@/components/Logo";
import { OccasionIcon } from "@/components/OccasionIcon";
import type { OrchestrationEvent, PlanResult } from "@/lib/schemas";
import { PROFILES, PROFILE_IDS, type ProfileId } from "@/lib/profiles";
import { EMPTY_FORM, exampleCollege, exampleWedding, toPayload, type FormValues } from "@/lib/planForm";
import { todayIST } from "@/lib/today";
import { useMode } from "@/lib/useMode";
import { getPlan, savePlan } from "@/lib/savedPlans";

// Results (with Recharts) is only needed once a plan exists: keep it out of the initial bundle.
const Results = dynamic(() => import("@/components/Results").then((m) => m.Results), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-white" aria-label="Loading your plan" />,
});

type Phase = "idle" | "running" | "done" | "error";

export default function PlanPage() {
  return (
    <Suspense>
      <KeyedPlanner />
    </Suspense>
  );
}

/** Remount the planner whenever the URL changes (New plan, or opening a saved plan from the sidebar). */
function KeyedPlanner() {
  const params = useSearchParams();
  return <Planner key={params.toString()} />;
}

function Planner() {
  const params = useSearchParams();
  const [mode, setMode] = useMode();
  const judge = mode === "judge";
  const [today, setToday] = useState("2026-12-09");
  const [form, setForm] = useState<FormValues>(EMPTY_FORM);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [editing, setEditing] = useState(true);
  const [events, setEvents] = useState<OrchestrationEvent[]>([]);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [retryable, setRetryable] = useState(true);
  const abortRef = useRef<AbortController | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = todayIST();
    setToday(t);
    const saved = params.get("id") ? getPlan(params.get("id")!) : undefined;
    if (saved) {
      setForm(saved.form);
      setResult(saved.result);
      setEvents(saved.events);
      setPhase("done");
      setEditing(false);
      return;
    }
    const ex = params.get("example");
    const occ = params.get("occasion") as ProfileId | null;
    if (ex === "wedding") setForm(exampleWedding(t));
    else if (ex === "college") setForm(exampleCollege(t));
    else if (occ && (PROFILE_IDS as readonly string[]).includes(occ)) {
      const p = PROFILES[occ];
      setForm({
        ...EMPTY_FORM,
        category: occ,
        durationDays: p.functionPresets ? String(Math.max(...p.functionPresets.map((f) => f.day))) : "1",
        functions: p.functionPresets ? p.functionPresets.map((f) => ({ name: f.name, day: String(f.day), guests: "", budget: "" })) : [],
        trackVendorPayments: occ.includes("wedding"),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async () => {
    setServerErrors({});
    setEditing(false);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase("running");
    setEvents([]);
    setResult(null);
    setErrorMsg("");
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify(toPayload(form)),
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        if (res.status === 400 && Array.isArray(body.fields)) {
          const fe: Record<string, string> = {};
          for (const f of body.fields) fe[f.field.startsWith("functions") ? "functions" : f.field] = f.message;
          setServerErrors(fe);
        }
        setRetryable(res.status !== 400);
        throw new Error(body.error ?? `Request failed (${res.status}).`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let finished = false;
      const collected: OrchestrationEvent[] = [];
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
          collected.push(ev);
          setEvents((p) => [...p, ev]);
          if (ev.type === "result") {
            setResult(ev.result);
            const all = [...collected, ev];
            savePlan({ title: form.eventType.trim() || PROFILES[form.category].label, form, result: ev.result, events: all.filter((x) => x.type !== "result") });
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

  const openJudgeReplay = () => {
    setMode("judge");
    setTimeout(() => feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
  };
  const stepCount = events.filter((e) => e.type !== "result").length;
  const showWizard = phase === "idle" || editing;

  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-10rem] -z-0 h-[26rem] w-[52rem] max-w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(91,157,255,.18),transparent)]" />
      {showWizard ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="text-center">
            <h1 className="display text-4xl font-extrabold tracking-tight sm:text-5xl">Plan your event</h1>
            <p className="mx-auto mt-2 max-w-xl text-lg text-ink-2">Four quick steps. Then three planners build it, check it and fix it while you watch.</p>
          </div>
          {judge && phase === "idle" && <JudgeGuide onSwitch={() => setMode("user")} />}
          <PlanWizard values={form} onChange={setForm} onSubmit={run} today={today} serverErrors={serverErrors} initialStep={params.get("example") ? 3 : 0} />
          {phase !== "idle" && (
            <p className="text-center">
              <button onClick={() => setEditing(false)} className="font-bold text-mastermind hover:underline">
                Back to my current plan
              </button>
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* compact summary of what's being planned */}
          <div className="no-print flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
            <span className="grid size-10 place-items-center rounded-xl bg-mastermind-soft text-mastermind">
              <OccasionIcon id={form.category} size={24} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{form.eventType || PROFILES[form.category].label}</p>
              <p className="text-sm text-ink-2">
                {form.eventDate} · {form.guests} guests · {form.currency} {Number(form.budget).toLocaleString("en-IN")}
                {Number(form.durationDays) > 1 ? ` · ${form.durationDays} days` : ""}
              </p>
            </div>
            {phase !== "running" && (
              <button onClick={() => setEditing(true)} className="rounded-full border border-line px-4 py-2 text-sm font-bold hover:border-ink">
                Edit details
              </button>
            )}
          </div>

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
            <div role="alert" className="rounded-2xl border-2 border-critic bg-critic-soft p-5">
              <p className="display text-xl font-extrabold text-critic">{funnyError(errorMsg).title}</p>
              <p className="mt-1 text-ink">{funnyError(errorMsg).joke}</p>
              <p className="mt-2 text-sm text-ink-2">
                What actually happened: {errorMsg} No partial or unchecked plan is shown, and your details are saved.
              </p>
              <div className="mt-3 flex gap-2">
                {retryable && (
                  <button onClick={run} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white hover:bg-critic">
                    Try again
                  </button>
                )}
                <button onClick={() => setEditing(true)} className="rounded-full border border-line bg-white px-5 py-2 text-sm font-bold">
                  Edit details
                </button>
              </div>
            </div>
          )}

          {result && phase === "done" && (
            <>
              {!judge && (
                <div className="no-print flex flex-col items-start gap-3 rounded-2xl border border-mastermind/25 bg-gradient-to-r from-mastermind-soft to-white p-4 sm:flex-row sm:items-center">
                  <LogoMark size={36} />
                  <p className="flex-1 text-[15px] text-ink">
                    <strong>Curious how this was made?</strong> Replay the {stepCount} real backend steps: what each planner did, what the checks caught, and what got fixed.
                  </p>
                  <button onClick={openJudgeReplay} className="shrink-0 rounded-full bg-mastermind px-4 py-2 text-sm font-bold text-white hover:bg-ink">
                    Open Judge view
                  </button>
                </div>
              )}
              <Results result={result} onEdit={() => setEditing(true)} mode={mode} initialTab={params.get("tab")} />
            </>
          )}

          {judge && events.length > 0 && (
            <div ref={feedRef} className="scroll-mt-28">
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
    </main>
  );
}
