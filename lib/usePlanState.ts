"use client";

/** Per-plan state kept in this browser only: the organiser's edits (what-if, swaps, quotes) and checklist ticks. */
import { useCallback, useEffect, useState } from "react";
import type { PlanResult } from "./schemas";
import { NO_EDITS, type PlanEdits } from "./planEdits";

const planKey = (r: PlanResult) => `${r.input.eventType}-${r.input.eventDate}-${r.plan.checklist.length}`;
export const checklistKey = (r: PlanResult) => `occasio-check-${planKey(r)}`;
export const editsKey = (r: PlanResult) => `occasio-edits-${planKey(r)}-${r.plan.budget.lines.length}`;

function useStored<T>(key: string, fallback: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(fallback);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setValue(raw ? { ...fallback, ...(JSON.parse(raw) as T) } : fallback);
    } catch {
      setValue(fallback);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fallback is a constant per call site
  }, [key]);
  const set = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage full or blocked: keep in memory */
      }
    },
    [key],
  );
  return [value, set];
}

export function usePlanEdits(r: PlanResult): [PlanEdits, (e: PlanEdits) => void] {
  return useStored<PlanEdits>(editsKey(r), NO_EDITS);
}

const NO_TICKS: Record<string, boolean> = {};
export function useChecklistTicks(r: PlanResult): [Record<string, boolean>, (id: string) => void] {
  const [done, setDone] = useStored<Record<string, boolean>>(checklistKey(r), NO_TICKS);
  const toggle = useCallback((id: string) => setDone({ ...done, [id]: !done[id] }), [done, setDone]);
  return [done, toggle];
}
