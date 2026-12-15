"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { decodeShare, type SharedPlan } from "@/lib/share";
import { savePlan } from "@/lib/savedPlans";
import { formFromInput } from "@/lib/planForm";
import { checklistKey, editsKey } from "@/lib/usePlanState";
import { useMode } from "@/lib/useMode";
import { hasEdits } from "@/lib/planEdits";

const Results = dynamic(() => import("@/components/Results").then((m) => m.Results), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-white" aria-label="Loading the shared plan" />,
});

type State = { s: "loading" } | { s: "error"; reason: "missing" | "damaged" | "invalid" } | { s: "ok"; plan: SharedPlan };

const WHY: Record<"missing" | "damaged" | "invalid", string> = {
  missing: "This link has no plan in it. Shared plan links are long because the whole plan travels inside them.",
  damaged: "This link looks cut off or changed. Some apps cut long links short. Ask whoever sent it to share it again.",
  invalid: "This link opened, but the plan inside didn't pass our checks, so nothing from it is shown.",
};

/** A plan someone shared: everything comes from the link's #fragment, which never reaches the server. */
export default function SharedPlanPage() {
  const router = useRouter();
  const [mode] = useMode();
  const [state, setState] = useState<State>({ s: "loading" });
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const load = () =>
      decodeShare(window.location.hash).then((r) => {
        if (!live) return;
        if (!r.ok) return setState({ s: "error", reason: r.reason });
        // carry the organiser's changes and ticks over, so the plan looks the way they sent it
        try {
          localStorage.setItem(editsKey(r.plan.result), JSON.stringify(r.plan.edits));
          localStorage.setItem(checklistKey(r.plan.result), JSON.stringify(r.plan.ticks));
        } catch {
          /* storage blocked: the plan still shows, without their changes */
        }
        setState({ s: "ok", plan: r.plan });
      });
    load();
    window.addEventListener("hashchange", load);
    return () => {
      live = false;
      window.removeEventListener("hashchange", load);
    };
  }, []);

  const keep = () => {
    if (state.s !== "ok") return null;
    const id = savedId ?? savePlan({ title: state.plan.result.input.eventType, form: formFromInput(state.plan.result.input), result: state.plan.result, events: [] });
    setSavedId(id);
    return id;
  };

  return (
    <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
      {state.s === "loading" && <div className="h-64 animate-pulse rounded-2xl bg-white" aria-label="Opening the shared plan" />}

      {state.s === "error" && (
        <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-line bg-white p-6">
          <h1 className="display text-2xl font-bold">This shared plan can&apos;t be opened</h1>
          <p className="mt-2 text-ink-2">{WHY[state.reason]}</p>
          <Link href="/plan" className="mt-5 inline-flex rounded-full bg-ink px-5 py-2 text-sm font-bold text-white hover:bg-mastermind">
            Plan your own event
          </Link>
        </div>
      )}

      {state.s === "ok" && (
        <div className="space-y-6">
          <div className="no-print flex flex-col gap-3 rounded-2xl border border-mastermind/30 bg-mastermind-soft p-4 sm:flex-row sm:items-center">
            <p className="flex-1 text-[15px] text-ink">
              <strong>Someone shared this plan with you.</strong> The whole plan is inside the link, so nothing was uploaded.
              {hasEdits(state.plan.edits) && " It includes the organiser's own changes."} Changes you make stay in this browser.
            </p>
            {savedId ? (
              <Link href={`/plan?id=${savedId}`} className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-mastermind">
                Saved. Open in my plans
              </Link>
            ) : (
              <button onClick={keep} className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white hover:bg-mastermind">
                Save to my plans
              </button>
            )}
          </div>
          <Results
            result={state.plan.result}
            mode={mode}
            onEdit={() => {
              const id = keep();
              if (id) router.push(`/plan?id=${id}`);
            }}
          />
        </div>
      )}
    </main>
  );
}
