/** Task-graph checks and dependency propagation for targeted revisions. */
import type { Task } from "../schemas";

/** Validate Mastermind's task graph: unique ids, known dependencies, no cycles. */
export function validateTaskGraph(tasks: Task[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const t of tasks) {
    if (ids.has(t.id)) errors.push(`Duplicate task id ${t.id}`);
    ids.add(t.id);
  }
  for (const t of tasks)
    for (const d of t.dependsOn) if (!ids.has(d)) errors.push(`Task ${t.id} depends on unknown task ${d}`);
  // cycle detection (DFS)
  const state = new Map<string, 0 | 1 | 2>();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const visit = (id: string): boolean => {
    const s = state.get(id) ?? 0;
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(id, 1);
    for (const d of byId.get(id)?.dependsOn ?? []) if (byId.has(d) && visit(d)) return true;
    state.set(id, 2);
    return false;
  };
  for (const t of tasks) if (visit(t.id)) {
    errors.push(`Dependency cycle involving ${t.id}`);
    break;
  }
  return errors;
}

/** Flagged tasks plus everything that (transitively) depends on them. */
export function affectedTasks(flagged: string[], tasks: Task[]): string[] {
  const dependents = new Map<string, string[]>();
  for (const t of tasks) for (const d of t.dependsOn) dependents.set(d, [...(dependents.get(d) ?? []), t.id]);
  const known = new Set(tasks.map((t) => t.id));
  const out = new Set<string>();
  const stack = flagged.filter((f) => known.has(f));
  while (stack.length) {
    const id = stack.pop()!;
    if (out.has(id)) continue;
    out.add(id);
    for (const dep of dependents.get(id) ?? []) stack.push(dep);
  }
  // keep Mastermind order
  return tasks.map((t) => t.id).filter((id) => out.has(id));
}
