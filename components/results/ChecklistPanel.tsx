"use client";

import type { PlanResult } from "@/lib/schemas";
import { useChecklistTicks } from "@/lib/usePlanState";
import { digestText, reminderText, toRemind, whatsappUrl, whenDue } from "@/lib/reminders";
import { todayIST } from "@/lib/today";

export function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.2c0-.1-.2-.2-.4-.3Z" />
    </svg>
  );
}

const waLink = "inline-flex items-center gap-1.5 rounded-lg font-bold text-[#3ddc84] hover:underline underline-offset-4";

export function ChecklistPanel({ r }: { r: PlanResult }) {
  const [done, toggle] = useChecklistTicks(r);
  const today = todayIST();
  const count = r.plan.checklist.filter((c) => done[c.id]).length;
  const soon = toRemind(r.plan.checklist, done, today);
  const prio = { high: "High", medium: "Medium", low: "Low" } as const;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm text-ink-2" aria-live="polite">
          {count} of {r.plan.checklist.length} done. Sorted by due date. Ticks are saved in this browser.
        </p>
        {soon.items.length > 0 && (
          <a href={whatsappUrl(digestText(soon.items, r.input, today))} target="_blank" rel="noopener noreferrer" className={`${waLink} text-sm`}>
            <WhatsAppIcon />
            Send {soon.thisWeek ? "this week's" : "the next"} {soon.items.length} to-do{soon.items.length === 1 ? "" : "s"} on WhatsApp
          </a>
        )}
      </div>
      <ul className="divide-y divide-line rounded-xl border border-line bg-white">
        {r.plan.checklist.map((c) => (
          <li key={c.id} className="flex items-start gap-2 pr-3">
            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 py-2.5 pl-3">
              <input type="checkbox" className="mt-1 size-4 accent-[#0b7a6f]" checked={!!done[c.id]} onChange={() => toggle(c.id)} />
              <span className="flex-1">
                <span className={`font-bold ${done[c.id] ? "text-ink-3 line-through" : ""}`}>{c.item}</span>
                <span className="block text-sm text-ink-2">
                  {c.owner} · due {c.dueDate}
                  {!done[c.id] && c.dueDate <= today && <span className="font-semibold text-critic"> ({whenDue(c.dueDate, today)})</span>}
                </span>
              </span>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold ${c.priority === "high" ? "bg-critic-soft text-critic" : c.priority === "medium" ? "bg-workhorse-soft text-workhorse" : "bg-paper text-ink-2"}`}>
                {prio[c.priority]}
              </span>
            </label>
            {!done[c.id] && (
              <a
                href={whatsappUrl(reminderText(c, r.input, today))}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Send a WhatsApp reminder: ${c.item}`}
                title="Send a reminder on WhatsApp"
                className={`${waLink} mt-1.5 grid size-8 shrink-0 place-items-center hover:bg-paper`}
              >
                <WhatsAppIcon size={18} />
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
