// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PlanWizard } from "@/components/PlanWizard";
import { Results } from "@/components/Results";
import { EMPTY_FORM, type FormValues } from "@/lib/planForm";
import type { PlanResult } from "@/lib/schemas";
import { budgetTotals } from "@/lib/validators";
import { festInput, goodPlan, taskPlan } from "./fixtures";

const TODAY = "2026-12-09";

// jsdom lacks these browser APIs used by Recharts / focus handling
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

afterEach(cleanup);

function Wizard({ onSubmit }: { onSubmit: () => void }) {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  return <PlanWizard values={values} onChange={setValues} onSubmit={onSubmit} today={TODAY} serverErrors={{}} />;
}

describe("PlanWizard", () => {
  it("blocks Continue until the occasion is described, with an accessible error", () => {
    render(<Wizard onSubmit={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toMatch(/what kind of event/i);
    expect(screen.getByLabelText(/describe it/i).getAttribute("aria-invalid")).toBe("true");
  });

  it("loads the wedding example straight into Review and submits", () => {
    const onSubmit = vi.fn();
    render(<Wizard onSubmit={onSubmit} />);
    fireEvent.click(screen.getByRole("button", { name: /3-day Indian wedding/i }));
    expect(screen.getByRole("heading", { name: /ready to plan/i })).toBeTruthy();
    expect(screen.getByText(/5 functions/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /plan my event/i }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("selecting an occasion is exposed as a radio choice", () => {
    render(<Wizard onSubmit={vi.fn()} />);
    const wedding = screen.getByRole("radio", { name: /^Indian wedding$/ });
    fireEvent.click(wedding);
    expect(wedding.getAttribute("aria-checked")).toBe("true");
  });
});

const plan = goodPlan();
const result: PlanResult = {
  input: festInput,
  taskPlan,
  plan,
  status: "compromises",
  statusReason: "No blocking issues remain.",
  issues: [{ id: "I1", round: 1, source: "code", rule: "BUDGET_LOW_CONTINGENCY", taskId: "T2", severity: "major", area: "budget", description: "Contingency was low", evidence: "", suggestedFix: "", status: "resolved", resolvedInRound: 2 }],
  rounds: [{ round: 1, codeFindings: [], aiIssues: [], criticSummary: "Fine.", revisedTasks: [], changeSummary: [] }],
  compromises: ["DIY decor"],
  totals: budgetTotals(plan, festInput.budget),
  llmCalls: 5,
  model: "mock",
  durationMs: 1234,
};

describe("Results dashboard", () => {
  it("User view hides the Audit tab; Judge view shows it", () => {
    const { unmount } = render(<Results result={result} onEdit={vi.fn()} mode="user" />);
    expect(screen.queryByRole("tab", { name: /audit/i })).toBeNull();
    unmount();
    render(<Results result={result} onEdit={vi.fn()} mode="judge" />);
    expect(screen.getByRole("tab", { name: /audit/i })).toBeTruthy();
  });

  it("tabs follow the WAI-ARIA pattern with arrow-key navigation", () => {
    render(<Results result={result} onEdit={vi.fn()} mode="user" />);
    const dashboard = screen.getByRole("tab", { name: /dashboard/i });
    expect(dashboard.getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(dashboard, { key: "ArrowRight" });
    const budget = screen.getByRole("tab", { name: /budget/i });
    expect(budget.getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(budget, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /schedule/i }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toMatch(/Opening ceremony/);
  });

  it("opens on the event dashboard: countdown, plan health, budget by source and a what-if panel", () => {
    localStorage.clear();
    render(<Results result={result} onEdit={vi.fn()} mode="user" />);
    const panel = screen.getByRole("tabpanel");
    for (const t of ["Countdown", "Plan health", "Checklist", "Budget", "What if", "Top risks"]) expect(within(panel).getByRole("region", { name: t })).toBeTruthy();
    expect(within(panel).getByText(/Quoted by vendors/)).toBeTruthy();
    expect(within(panel).getAllByRole("slider")).toHaveLength(2);
  });

  it("a quote entered on a budget line re-prices the plan in code and is shown as Quoted", () => {
    localStorage.clear();
    render(<Results result={result} onEdit={vi.fn()} mode="user" />);
    fireEvent.click(screen.getByRole("tab", { name: /budget/i }));
    fireEvent.click(screen.getAllByRole("button", { name: "Add quote" })[0]);
    fireEvent.change(screen.getByLabelText(/Quoted amount/), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText(/^From/), { target: { value: "Test Hall" } });
    fireEvent.click(screen.getByRole("button", { name: "Save quote" }));
    expect(screen.getByText(/Quoted: .*1,000 by Test Hall/)).toBeTruthy();
    expect(screen.getAllByRole("status").some((s) => /You changed this plan/.test(s.textContent ?? ""))).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Undo all my changes" }));
    expect(screen.queryByText(/Quoted: .*1,000 by Test Hall/)).toBeNull();
  });

  it("announces the verdict as a status and shows the computed totals", () => {
    render(<Results result={result} onEdit={vi.fn()} mode="user" />);
    expect(screen.getByRole("status").textContent).toMatch(/Feasible with compromises/);
    expect(screen.getAllByText(/1,95,000/).length).toBeGreaterThan(0);
  });
});
