/**
 * Issue ledger: tracks every issue (from code checks and from Devil's Advocate) across review rounds.
 * Each round it marks issues that disappeared as resolved, refreshes ones that persist, and opens new ones.
 */
import type { CriticIssue, Issue, Task, ValidationFinding } from "./schemas";

/** Rules that fire at most once per plan: matched across rounds by rule id, since numbers in the message change. */
const SINGLETON_RULES = new Set([
  "BUDGET_OVER_LIMIT",
  "BUDGET_LOW_CONTINGENCY",
  "BUDGET_UNDERUSED",
  "GUEST_BUDGET_EXTREMELY_LOW",
  "GUEST_FOOD_PER_HEAD_LOW",
  "BUDGET_INVALID_CONTINGENCY",
  "UNKNOWN_TASK_REF",
]);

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

export function ruleArea(code: string): string {
  if (code.startsWith("BUDGET") || code.startsWith("GUEST")) return "budget";
  if (code.startsWith("SCHEDULE")) return "schedule";
  if (code.startsWith("CHECKLIST")) return "checklist";
  return "completeness";
}

/** Attribute an issue to a real task id (validators sometimes can't, e.g. "contingency too low"). */
export function resolveTaskId(taskId: string, area: string, tasks: Task[]): string {
  if (tasks.some((t) => t.id === taskId)) return taskId;
  const category = AREA_TO_CATEGORY[area] ?? "logistics";
  return (tasks.find((t) => t.category === category) ?? tasks[0]).id;
}

const codeKey = (rule: string, taskId: string, message: string) => (SINGLETON_RULES.has(rule) ? `code:${rule}` : `code:${rule}:${taskId}:${message}`);
const aiKey = (taskId: string, area: string) => `ai:${taskId}:${area}`;
const keyOf = (i: Issue) => (i.source === "code" ? codeKey(i.rule ?? "", i.taskId, i.description) : aiKey(i.taskId, i.area));
const withHeuristicNote = (f: ValidationFinding) => f.evidence + (f.kind === "heuristic" ? " (heuristic)" : "");

export class IssueLedger {
  readonly issues: Issue[] = [];
  private seq = 0;

  constructor(private readonly tasks: Task[]) {}

  open(): Issue[] {
    return this.issues.filter((i) => i.status === "open");
  }

  blocking(): Issue[] {
    return this.open().filter((i) => BLOCKING.has(i.severity));
  }

  /** Update the ledger with one round's findings. Returns the issues that this round resolved. */
  reconcile(round: number, findings: ValidationFinding[], aiIssues: CriticIssue[]): Issue[] {
    const code = findings.map((f) => {
      const taskId = resolveTaskId(f.taskId, ruleArea(f.code), this.tasks);
      return { key: codeKey(f.code, taskId, f.message), f, taskId };
    });
    const ai = aiIssues.map((c) => {
      const taskId = resolveTaskId(c.taskId, c.area, this.tasks);
      return { key: aiKey(taskId, c.area), c, taskId };
    });
    const seen = new Set([...code.map((x) => x.key), ...ai.map((x) => x.key)]);

    const resolved: Issue[] = [];
    for (const prev of this.open()) {
      if (!seen.has(keyOf(prev))) {
        prev.status = "resolved";
        prev.resolvedInRound = round;
        resolved.push(prev);
      }
    }

    const byKey = new Map(this.open().map((i) => [keyOf(i), i]));
    for (const { key, f, taskId } of code) {
      const existing = byKey.get(key);
      if (existing) {
        Object.assign(existing, { description: f.message, evidence: withHeuristicNote(f), severity: f.severity });
        continue;
      }
      byKey.set(key, this.add({ round, source: "code", rule: f.code, taskId, severity: f.severity, area: ruleArea(f.code), description: f.message, evidence: withHeuristicNote(f), suggestedFix: f.suggestedFix }));
    }
    for (const { key, c, taskId } of ai) {
      const existing = byKey.get(key);
      if (existing) {
        Object.assign(existing, { description: c.description, evidence: c.evidence, suggestedFix: c.suggestedFix, severity: c.severity });
        continue;
      }
      byKey.set(key, this.add({ round, source: "ai", taskId, severity: c.severity, area: c.area, description: c.description, evidence: c.evidence, suggestedFix: c.suggestedFix }));
    }
    return resolved;
  }

  /** Close the books: any blocking issue still open is unresolved. */
  finalize(): { open: Issue[]; unresolved: Issue[] } {
    const open = this.open();
    const unresolved = open.filter((i) => BLOCKING.has(i.severity));
    for (const i of unresolved) i.status = "unresolved";
    return { open, unresolved };
  }

  private add(fields: Omit<Issue, "id" | "status">): Issue {
    const issue: Issue = { id: `I${++this.seq}`, status: "open", ...fields };
    this.issues.push(issue);
    return issue;
  }
}
