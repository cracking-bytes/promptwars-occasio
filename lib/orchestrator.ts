/**
 * Orchestration engine — explicit state, bounded correction loop.
 *
 *   input → Mastermind(tasks) → Workhorse(plan) → [validators → Devil's Advocate → (revise affected tasks)] × ≤2 → final
 *
 * The final status is computed in code from the remaining open issues — never by an LLM.
 */
import {
  type CriticIssue,
  type CriticReview,
  type EventInput,
  type EventPlan,
  type FinalStatus,
  type Issue,
  type OrchestrationEvent,
  type PlanResult,
  type Revision,
  type RoundRecord,
  type Task,
  type TaskPlan,
  type ValidationFinding,
  CriticReviewSchema,
  EventPlanSchema,
  RevisionSchema,
  TaskPlanSchema,
  toMinutes,
} from "./schemas";
import { type LLM, LLMError, generateStructured } from "./llm";
import { affectedTasks, budgetTotals, fmtMoney, runAllValidators, validateTaskGraph } from "./validators";
import { MASTERMIND_SYSTEM, mastermindUser } from "./prompts/mastermind";
import { WORKHORSE_REVISE_SYSTEM, WORKHORSE_SYSTEM, workhorseReviseUser, workhorseUser } from "./prompts/workhorse";
import { CRITIC_SYSTEM, criticUser } from "./prompts/critic";
import { PROFILES, guessProfile, profileForPrompt } from "./profiles";

export const MAX_REVISION_ROUNDS = 2;

export type OrchestratorOptions = {
  llm: LLM;
  today: string;
  emit: (e: OrchestrationEvent) => void;
  /** Soft wall-clock budget; when exceeded no further revision rounds start. */
  timeBudgetMs?: number;
  now?: () => number;
};

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Rules that can fire at most once per plan: match across rounds by rule id, since numbers in the message change. */
const SINGLETON_RULES = new Set(["BUDGET_OVER_LIMIT", "BUDGET_LOW_CONTINGENCY", "BUDGET_UNDERUSED", "GUEST_BUDGET_EXTREMELY_LOW", "GUEST_FOOD_PER_HEAD_LOW", "BUDGET_INVALID_CONTINGENCY", "UNKNOWN_TASK_REF"]);
const codeKey = (rule: string, taskId: string, message: string) => (SINGLETON_RULES.has(rule) ? `code:${rule}` : `code:${rule}:${taskId}:${message}`);

const BLOCKING = new Set(["critical", "major"]);

const AREA_TO_CATEGORY: Record<string, Task["category"]> = {
  budget: "budget",
  guests: "budget",
  schedule: "schedule",
  checklist: "checklist",
  logistics: "logistics",
  risk: "risk",
  completeness: "logistics",
};

function ruleArea(code: string): string {
  if (code.startsWith("BUDGET") || code.startsWith("GUEST")) return "budget";
  if (code.startsWith("SCHEDULE")) return "schedule";
  if (code.startsWith("CHECKLIST")) return "checklist";
  return "completeness";
}

/** Attribute an issue to a real task id (validators sometimes can't, e.g. "contingency too low"). */
function resolveTaskId(taskId: string, area: string, tasks: Task[]): string {
  if (tasks.some((t) => t.id === taskId)) return taskId;
  const cat = AREA_TO_CATEGORY[area] ?? "logistics";
  return (tasks.find((t) => t.category === cat) ?? tasks[0]).id;
}

/** Remove items for revised tasks, then add the revision; renumber ids so they stay unique. */
export function mergeRevision(plan: EventPlan, rev: Revision, revised: string[]): EventPlan {
  const keep = <T extends { taskId: string }>(arr: T[]) => arr.filter((x) => !revised.includes(x.taskId));
  const onlyRevised = <T extends { taskId: string }>(arr: T[]) => arr.filter((x) => revised.includes(x.taskId));
  const schedule = [...keep(plan.schedule), ...onlyRevised(rev.schedule)].sort(
    (a, b) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start),
  );
  const merged: EventPlan = {
    schedule,
    budget: { lines: [...keep(plan.budget.lines), ...onlyRevised(rev.budgetLines)], contingency: rev.contingency },
    checklist: [...keep(plan.checklist), ...onlyRevised(rev.checklist)].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    risks: [...keep(plan.risks), ...onlyRevised(rev.risks)],
    hampers: [...keep(plan.hampers ?? []), ...onlyRevised(rev.hampers ?? [])],
    assumptions: rev.assumptions.length ? rev.assumptions : plan.assumptions,
  };
  return renumber(merged);
}

export function renumber(plan: EventPlan): EventPlan {
  return {
    ...plan,
    schedule: plan.schedule.map((x, i) => ({ ...x, id: `S${i + 1}` })),
    budget: { ...plan.budget, lines: plan.budget.lines.map((x, i) => ({ ...x, id: `B${i + 1}` })) },
    checklist: plan.checklist.map((x, i) => ({ ...x, id: `C${i + 1}` })),
    risks: plan.risks.map((x, i) => ({ ...x, id: `R${i + 1}` })),
    hampers: (plan.hampers ?? []).map((x, i) => ({ ...x, id: `H${i + 1}` })),
  };
}

function sortPlan(plan: EventPlan): EventPlan {
  return renumber({
    ...plan,
    schedule: [...plan.schedule].sort((a, b) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start)),
    checklist: [...plan.checklist].sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  });
}

/** Strip noise before sending plan JSON back into prompts (keeps token use down). */
const compact = (v: unknown) => JSON.stringify(v);

export async function runOrchestration(rawInput: EventInput, opts: OrchestratorOptions): Promise<PlanResult> {
  const { llm, today } = opts;
  let input = rawInput;
  const now = opts.now ?? Date.now;
  const t0 = now();
  const timeBudget = opts.timeBudgetMs ?? 200_000;
  const emit = (e: DistributiveOmit<OrchestrationEvent, "t">) => opts.emit({ ...e, t: now() - t0 } as OrchestrationEvent);
  let llmCalls = 0;
  const call = async <T>(
    agent: "mastermind" | "workhorse" | "critic",
    system: string,
    user: string,
    schema: import("zod").ZodType<T>,
    temperature?: number,
  ): Promise<T> => {
    llmCalls++;
    return generateStructured(llm, { agent, system, user, schema, temperature }, (err) => {
      llmCalls++;
      emit({ type: "log", agent, level: "warn", message: `Output failed schema validation (${err.slice(0, 140)}). Asking for a corrected version.` });
    });
  };

  // Event Intelligence Profile: explicit category, else a best-effort guess from the event type
  const profileId = input.category ?? guessProfile(input.eventType);
  input = { ...input, category: profileId };
  const profileJson = profileForPrompt(profileId);
  const inputJson = compact(input);

  /* 1. Mastermind ------------------------------------------------- */
  emit({ type: "stage", stage: "plan", agent: "mastermind", message: `Analysing a ${input.eventType} for ${input.guests} guests on ${input.eventDate}` });
  emit({
    type: "log",
    agent: "system",
    message: `Loaded the "${PROFILES[profileId].label}" planning profile${input.functions.length ? ` with ${input.functions.length} functions over ${input.durationDays} day(s)` : ""}.`,
  });
  let taskPlan: TaskPlan = await call("mastermind", MASTERMIND_SYSTEM, mastermindUser(inputJson, today, profileJson), TaskPlanSchema, 0.5);
  let graphErrors = validateTaskGraph(taskPlan.tasks);
  if (graphErrors.length) {
    emit({ type: "log", agent: "validator", level: "warn", message: `Task graph rejected: ${graphErrors.join("; ")}. Re-planning.` });
    taskPlan = await call(
      "mastermind",
      MASTERMIND_SYSTEM,
      `${mastermindUser(inputJson, today, profileJson)}\n\nYour previous task graph was invalid: ${graphErrors.join("; ")}. Fix the ids/dependencies.`,
      TaskPlanSchema,
      0.3,
    );
    graphErrors = validateTaskGraph(taskPlan.tasks);
    if (graphErrors.length) {
      // drop bad edges rather than fail: unknown deps and cycles are removed deterministically
      const ids = new Set(taskPlan.tasks.map((t) => t.id));
      const order = new Map(taskPlan.tasks.map((t, i) => [t.id, i]));
      taskPlan = {
        ...taskPlan,
        tasks: taskPlan.tasks.map((t) => ({
          ...t,
          dependsOn: t.dependsOn.filter((d) => ids.has(d) && (order.get(d) ?? 99) < (order.get(t.id) ?? 0)),
        })),
      };
      emit({ type: "log", agent: "validator", level: "warn", message: "Removed invalid dependency edges in code to keep the graph acyclic." });
    }
  }
  const tasks = taskPlan.tasks;
  const taskPlanJson = compact(taskPlan);
  emit({ type: "tasks", agent: "mastermind", tasks, summary: taskPlan.eventSummary });

  /* 2. Workhorse --------------------------------------------------- */
  emit({ type: "stage", stage: "execute", agent: "workhorse", message: `Executing ${tasks.length} tasks` });
  let plan: EventPlan = sortPlan(await call("workhorse", WORKHORSE_SYSTEM, workhorseUser(inputJson, taskPlanJson, today, profileJson), EventPlanSchema, 0.5));
  {
    const tt = budgetTotals(plan, input.budget);
    emit({
      type: "log",
      agent: "workhorse",
      message: `Drafted ${plan.schedule.length} schedule slots, ${plan.budget.lines.length} budget lines (${fmtMoney(tt.total, input.currency)} incl. reserve), ${plan.checklist.length} checklist items, ${plan.risks.length} risks${plan.hampers.length ? `, ${plan.hampers.length} hamper types` : ""}.`,
    });
  }

  /* 3. Review / revise loop --------------------------------------- */
  const issues: Issue[] = [];
  const rounds: RoundRecord[] = [];
  let compromises: string[] = [];
  let issueSeq = 0;
  let stoppedForTime = false;

  for (let round = 1; round <= MAX_REVISION_ROUNDS + 1; round++) {
    // 3a. deterministic validation
    emit({ type: "stage", stage: "check", agent: "validator", round, message: round === 1 ? "Running deterministic checks" : "Re-validating the entire revised plan" });
    const findings: ValidationFinding[] = runAllValidators(plan, input, tasks, today);
    emit({ type: "findings", agent: "validator", round, findings });

    // 3b. AI review
    emit({ type: "stage", stage: "review", agent: "critic", round, message: round === 1 ? "Devil's Advocate is auditing the draft" : `Devil's Advocate is re-auditing (round ${round})` });
    const previousOpen = issues.filter((i) => i.status === "open");
    const review: CriticReview = await call(
      "critic",
      CRITIC_SYSTEM,
      criticUser({
        inputJson,
        taskPlanJson,
        planJson: compact(plan),
        codeFindingsJson: compact(findings.map(({ code, severity, message, evidence }) => ({ code, severity, message, evidence }))),
        round,
        previousIssuesJson: compact(previousOpen.filter((i) => i.source === "ai").map(({ id, taskId, area, description }) => ({ id, taskId, area, description }))),
        today,
        profileJson,
      }),
      CriticReviewSchema,
      0.3,
    );
    compromises = review.compromises;
    emit({ type: "review", agent: "critic", round, issues: review.issues, summary: review.summary });

    // 3c. reconcile issue ledger: previous open issues that no longer appear are resolved
    const currentCode = findings.map((f) => ({
      key: codeKey(f.code, resolveTaskId(f.taskId, ruleArea(f.code), tasks), f.message),
      f,
    }));
    const currentAi = review.issues.map((c) => ({ key: `ai:${resolveTaskId(c.taskId, c.area, tasks)}:${c.area}`, c }));
    const seenKeys = new Set([...currentCode.map((x) => x.key), ...currentAi.map((x) => x.key)]);
    const keyOf = (i: Issue) => (i.source === "code" ? codeKey(i.rule ?? "", i.taskId, i.description) : `ai:${i.taskId}:${i.area}`);
    for (const prev of previousOpen) {
      if (!seenKeys.has(keyOf(prev))) {
        prev.status = "resolved";
        prev.resolvedInRound = round;
        emit({ type: "log", agent: prev.source === "code" ? "validator" : "critic", level: "success", message: `Resolved: ${prev.description}` });
      }
    }
    const openByKey = new Map(issues.filter((i) => i.status === "open").map((i) => [keyOf(i), i]));
    for (const { key, f } of currentCode) {
      const existing = openByKey.get(key);
      if (existing) {
        Object.assign(existing, { description: f.message, evidence: f.evidence + (f.kind === "heuristic" ? " (heuristic)" : ""), severity: f.severity });
        continue;
      }
      const iss: Issue = {
        id: `I${++issueSeq}`,
        round,
        source: "code",
        rule: f.code,
        taskId: resolveTaskId(f.taskId, ruleArea(f.code), tasks),
        severity: f.severity,
        area: ruleArea(f.code),
        description: f.message,
        evidence: f.evidence + (f.kind === "heuristic" ? " (heuristic)" : ""),
        suggestedFix: f.suggestedFix,
        status: "open",
      };
      issues.push(iss);
      openByKey.set(key, iss);
    }
    for (const { key, c } of currentAi) {
      const existing = openByKey.get(key);
      if (existing) {
        Object.assign(existing, { description: c.description, evidence: c.evidence, suggestedFix: c.suggestedFix, severity: c.severity });
        continue;
      }
      const iss: Issue = {
        id: `I${++issueSeq}`,
        round,
        source: "ai",
        taskId: resolveTaskId(c.taskId, c.area, tasks),
        severity: c.severity,
        area: c.area,
        description: c.description,
        evidence: c.evidence,
        suggestedFix: c.suggestedFix,
        status: "open",
      };
      issues.push(iss);
      openByKey.set(key, iss);
    }

    const record: RoundRecord = { round, codeFindings: findings, aiIssues: review.issues, criticSummary: review.summary, revisedTasks: [], changeSummary: [] };
    rounds.push(record);

    const blocking = issues.filter((i) => i.status === "open" && BLOCKING.has(i.severity));
    if (blocking.length === 0) {
      emit({ type: "log", agent: "critic", level: "success", message: round === 1 ? "No blocking issues found in the draft." : "All blocking issues are resolved." });
      break;
    }
    if (round > MAX_REVISION_ROUNDS) {
      emit({ type: "log", agent: "system", level: "warn", message: `Correction limit reached (${MAX_REVISION_ROUNDS} rounds). ${blocking.length} blocking issue(s) remain and will be reported.` });
      break;
    }
    if (now() - t0 > timeBudget) {
      stoppedForTime = true;
      emit({ type: "log", agent: "system", level: "warn", message: "Time budget reached; stopping further revisions and reporting remaining issues honestly." });
      break;
    }

    // 3d. targeted, dependency-aware revision
    const flagged = [...new Set(blocking.map((i) => i.taskId))];
    const revise = affectedTasks(flagged, tasks);
    const toFix = issues.filter((i) => i.status === "open" && revise.includes(i.taskId));
    const lockedAllocated = plan.budget.lines.filter((l) => !revise.includes(l.taskId)).reduce((s, l) => s + l.amount, 0);
    const dependents = revise.filter((id) => !flagged.includes(id));
    emit({
      type: "stage",
      stage: "revise",
      agent: "workhorse",
      round,
      message: `Revising ${flagged.join(", ")}${dependents.length ? ` + dependent ${dependents.join(", ")}` : ""} to fix ${toFix.length} issue(s)`,
    });
    const rev = await call(
      "workhorse",
      WORKHORSE_REVISE_SYSTEM,
      workhorseReviseUser({
        inputJson,
        taskPlanJson,
        currentPlanJson: compact(plan),
        tasksToRevise: revise,
        issuesJson: compact(toFix.map(({ id, source, taskId, severity, description, evidence, suggestedFix }) => ({ id, source, taskId, severity, description, evidence, suggestedFix }))),
        lockedAllocated,
        budget: input.budget,
        today,
        profileJson,
        keptItems: [
          ...plan.budget.lines.filter((l) => !revise.includes(l.taskId)).map((l) => `budget: ${l.item} (${l.amount})`),
          ...(plan.hampers ?? []).filter((h) => !revise.includes(h.taskId)).map((h) => `hamper: ${h.name} × ${h.quantity}`),
        ],
      }),
      RevisionSchema,
      0.3,
    );
    plan = mergeRevision(plan, rev, revise);
    record.revisedTasks = revise;
    record.changeSummary = rev.changeSummary;
    emit({ type: "revision", agent: "workhorse", round, tasks: revise, changes: rev.changeSummary });
  }

  /* 4. Final status (computed, never asserted by an LLM) ----------- */
  const open = issues.filter((i) => i.status === "open");
  const openBlocking = open.filter((i) => BLOCKING.has(i.severity));
  for (const i of openBlocking) i.status = "unresolved";
  let status: FinalStatus;
  let statusReason: string;
  if (openBlocking.length) {
    status = "unresolved";
    statusReason = `${openBlocking.length} critical/major issue(s) remain after ${rounds.length - 1} correction round(s)${stoppedForTime ? " (stopped early: time limit)" : ""}. Review them before relying on this plan.`;
  } else if (open.length || compromises.length) {
    status = "compromises";
    statusReason = `No blocking issues remain. ${open.length} minor note(s) and ${compromises.length} accepted trade-off(s) are listed below.`;
  } else {
    status = "validated";
    statusReason = "All deterministic checks passed and Devil's Advocate raised no open issues.";
  }
  const totals = budgetTotals(plan, input.budget);
  const result: PlanResult = {
    input,
    taskPlan,
    plan,
    status,
    statusReason,
    issues,
    rounds,
    compromises,
    totals,
    llmCalls,
    model: llm.model,
    durationMs: now() - t0,
  };
  emit({ type: "stage", stage: "final", agent: "system", message: statusReason });
  return result;
}

export { LLMError };
export type { CriticIssue };
