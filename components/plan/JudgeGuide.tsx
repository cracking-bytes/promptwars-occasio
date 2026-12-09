import { AGENTS } from "../AgentFeed";

export function JudgeGuide({ onSwitch }: { onSwitch: () => void }) {
  const trio = [
    { a: AGENTS.mastermind, says: "Breaks the event into 5–9 dependency-ordered tasks using the selected Event Intelligence Profile." },
    { a: AGENTS.workhorse, says: "Executes the tasks into a structured plan, every item tagged with its task and function." },
    { a: AGENTS.critic, says: "Audits against your inputs and the profile, receiving the code findings as facts it can't dispute." },
    { a: AGENTS.validator, says: "15 deterministic rules: arithmetic, overlaps, deadlines, per-function days and budgets, advances, prohibited items." },
  ];
  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-mastermind/25 bg-white p-6">
        <p className="display text-2xl font-extrabold">How to evaluate Occasio in 2 minutes</p>
        <ol className="mt-4 space-y-3 text-[15px]">
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">1</span>
            <span>
              <strong>Experience it as a user.</strong> Switch to{" "}
              <button onClick={onSwitch} className="font-bold text-mastermind underline underline-offset-4">
                User view
              </button>
              , load the 3-day Indian wedding example and plan it. You&apos;ll see only what an organiser sees.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">2</span>
            <span>
              <strong>Open Judge view on the same result.</strong> The full transcript of real backend events replays: tasks assigned, code findings, critic issues, targeted revisions.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="display grid size-7 shrink-0 place-items-center rounded-full bg-ink font-bold text-white">3</span>
            <span>
              <strong>Check the Audit tab.</strong> Every issue is labelled code-verified or AI judgement, with evidence, the fix requested and the round it was resolved. The verdict is computed in code.
            </span>
          </li>
        </ol>
        <p className="mt-4 text-sm text-ink-3">Or stay in Judge view and run a plan to watch the agents live.</p>
      </div>
      <ol className="space-y-3">
        {trio.map(({ a, says }) => (
          <li key={a.name} className={`flex gap-4 rounded-2xl border-l-4 ${a.ring} bg-white p-4`}>
            <span aria-hidden className={`display grid size-11 shrink-0 place-items-center rounded-full ${a.bg} text-lg font-bold text-white`}>
              {a.initial}
            </span>
            <div>
              <p className="display text-xl font-bold">{a.name}</p>
              <p className="text-ink-2">{says}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="rounded-2xl border border-dashed border-validator bg-validator-soft/60 p-4 text-[15px]">
        <p className="font-bold text-validator">The loop, bounded and honest</p>
        <p className="mt-1 text-ink">
          Issues go into a ledger. Workhorse revises only the flagged tasks plus their dependents, then the whole plan is re-validated, with at most 2 rounds and at most 7 model calls. Anything still open is reported as <em>Unresolved constraints</em>, never hidden.
        </p>
      </div>
    </div>
  );
}
