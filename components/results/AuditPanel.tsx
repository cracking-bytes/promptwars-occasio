"use client";

import type { Issue, PlanResult } from "@/lib/schemas";
import { VALIDATOR_CATALOG } from "@/lib/validators";
import { AGENTS, SeverityTag, SourceTag } from "../AgentFeed";
import { taskTitle } from "./shared";

function IssueRow({ i, r }: { i: Issue; r: PlanResult }) {
  const status =
    i.status === "resolved"
      ? { t: `Fixed in round ${i.resolvedInRound}`, c: "text-validator" }
      : i.status === "unresolved"
        ? { t: "Unresolved", c: "text-critic" }
        : { t: "Open note", c: "text-ink-2" };
  return (
    <li className="rounded-xl border border-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="font-bold text-ink-3">{i.id}</span>
        <SourceTag source={i.source} />
        <SeverityTag s={i.severity} />
        <span className="text-ink-2">
          {i.taskId} {taskTitle(r, i.taskId)}
        </span>
        <span className={`ml-auto font-bold ${status.c}`}>
          {i.status === "resolved" ? "✓ " : i.status === "unresolved" ? "! " : ""}
          {status.t}
        </span>
      </div>
      <p className="mt-1 font-bold">{i.description}</p>
      {i.evidence && <p className="text-sm text-ink-2">Evidence: {i.evidence}</p>}
      {i.suggestedFix && <p className="text-sm text-ink-2">Requested fix: {i.suggestedFix}</p>}
    </li>
  );
}

export function AuditPanel({ r }: { r: PlanResult }) {
  const order = { unresolved: 0, open: 1, resolved: 2 } as const;
  const sorted = [...r.issues].sort((a, b) => order[a.status] - order[b.status]);
  return (
    <div className="space-y-6">
      <p className="text-[15px] text-ink-2">
        Two kinds of checks ran on this plan. <strong className="text-validator">Code-verified</strong> checks are deterministic rules that give the same answer every time.{" "}
        <strong className="text-critic">AI judgements</strong> come from the Devil&apos;s Advocate agent and cover practicality and completeness, which code can&apos;t prove.
      </p>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Issues raised ({r.issues.length})</h3>
        {sorted.length ? (
          <ul className="space-y-2">
            {sorted.map((i) => (
              <IssueRow key={i.id} i={i} r={r} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Neither the code checks nor Devil&apos;s Advocate raised any issue.</p>
        )}
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Revision history</h3>
        <ol className="space-y-3">
          {r.rounds.map((rd) => (
            <li key={rd.round} className="rounded-xl border border-line bg-white p-3 text-[15px]">
              <p className="font-bold">
                Round {rd.round}: {rd.codeFindings.filter((f) => f.severity !== "minor").length} blocking code finding(s), {rd.aiIssues.length} AI issue(s)
              </p>
              <p className="mt-1 text-ink-2">
                <span className={`font-bold ${AGENTS.critic.text}`}>Devil&apos;s Advocate: </span>
                {rd.criticSummary}
              </p>
              {rd.revisedTasks.length > 0 && (
                <div className="mt-2">
                  <p>
                    <span className={`font-bold ${AGENTS.workhorse.text}`}>Workhorse revised </span>
                    {rd.revisedTasks.map((t) => `${t} ${taskTitle(r, t)}`).join(", ")}
                  </p>
                  <ul className="mt-1 list-disc pl-5 text-ink-2">
                    {rd.changeSummary.map((c, k) => (
                      <li key={k}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Rules the code checks</h3>
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {VALIDATOR_CATALOG.map((v) => (
            <li key={v.code} className="flex gap-2">
              <span aria-hidden className="text-validator">
                ✓
              </span>
              <span>
                {v.what}
                {v.kind === "heuristic" && <span className="text-ink-3"> (heuristic warning)</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="display mb-2 text-xl font-bold">Mastermind&apos;s task plan</h3>
        <ul className="space-y-1.5 text-[15px]">
          {r.taskPlan.tasks.map((t) => (
            <li key={t.id}>
              <span className="font-bold text-mastermind">{t.id}</span> <span className="font-bold">{t.title}</span>
              {t.dependsOn.length > 0 && <span className="text-ink-3"> (after {t.dependsOn.join(", ")})</span>}
              <span className="block text-sm text-ink-2">{t.description}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-ink-3">
        {r.model} · {r.llmCalls} model calls · {(r.durationMs / 1000).toFixed(0)}s
      </p>
    </div>
  );
}
