"use client";

import type { OrchestrationEvent, PlanResult } from "./schemas";
import type { FormValues } from "./planForm";

/** Plans saved in this browser only (no server storage). */
export type SavedPlan = {
  id: string;
  title: string;
  createdAt: number;
  form: FormValues;
  result: PlanResult;
  events: OrchestrationEvent[];
};
export type SavedPlanMeta = Pick<SavedPlan, "id" | "title" | "createdAt"> & { category: FormValues["category"]; status: PlanResult["status"]; date: string };

const KEY = "occasio-plans";
const EVT = "occasio-plans-change";
const MAX = 8;

function readAll(): SavedPlan[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as SavedPlan[];
  } catch {
    return [];
  }
}

function writeAll(list: SavedPlan[]) {
  // drop the oldest plans (then their transcripts) if storage is full
  let l = list.slice(0, MAX);
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      localStorage.setItem(KEY, JSON.stringify(l));
      break;
    } catch {
      l = attempt < 2 ? l.slice(0, Math.max(1, l.length - 2)) : l.map((p) => ({ ...p, events: [] }));
    }
  }
  window.dispatchEvent(new Event(EVT));
}

export function savePlan(p: Omit<SavedPlan, "id" | "createdAt">): string {
  const id = Math.random().toString(36).slice(2, 10);
  writeAll([{ ...p, id, createdAt: Date.now() }, ...readAll()]);
  return id;
}

export function getPlan(id: string): SavedPlan | undefined {
  return readAll().find((p) => p.id === id);
}

export function removePlan(id: string) {
  writeAll(readAll().filter((p) => p.id !== id));
}

export function listPlans(): SavedPlanMeta[] {
  return readAll().map((p) => ({ id: p.id, title: p.title, createdAt: p.createdAt, category: p.form.category, status: p.result.status, date: p.form.eventDate }));
}

export function onPlansChange(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}
