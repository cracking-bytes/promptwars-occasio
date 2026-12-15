/**
 * WhatsApp reminders, browser only: build the message text and a wa.me link. The organiser picks the contact in
 * WhatsApp; nothing is sent by Occasio and no phone numbers are stored.
 */
import type { ChecklistItem, EventInput } from "./schemas";
import { REMINDER_WINDOW_DAYS } from "./config";

const DAY = 86_400_000;
const days = (from: string, to: string) => Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / DAY);

export function prettyDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** "today", "tomorrow", "in 5 days", "2 days overdue". */
export function whenDue(due: string, today: string): string {
  const d = days(today, due);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d > 1) return `in ${d} days`;
  return d === -1 ? "1 day overdue" : `${-d} days overdue`;
}

/** Open items that are overdue or due within the window, soonest first. */
export function dueSoon(items: ChecklistItem[], done: Record<string, boolean>, today: string, windowDays = REMINDER_WINDOW_DAYS): ChecklistItem[] {
  return items.filter((c) => !done[c.id] && days(today, c.dueDate) <= windowDays).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** What a digest should cover: this week's items, or when nothing is that close, the next few open ones. */
export function toRemind(items: ChecklistItem[], done: Record<string, boolean>, today: string, max = 5): { items: ChecklistItem[]; thisWeek: boolean } {
  const soon = dueSoon(items, done, today);
  if (soon.length) return { items: soon, thisWeek: true };
  return { items: items.filter((c) => !done[c.id]).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, max), thisWeek: false };
}

const eventLine = (i: EventInput) => `${i.eventType} on ${prettyDate(i.eventDate)}`;

export function reminderText(c: ChecklistItem, input: EventInput, today: string): string {
  return [
    `Reminder for the ${eventLine(input)}:`,
    `*${c.item}*`,
    `Due ${prettyDate(c.dueDate)} (${whenDue(c.dueDate, today)})${c.owner ? `, owner: ${c.owner}` : ""}.`,
  ].join("\n");
}

export function digestText(items: ChecklistItem[], input: EventInput, today: string): string {
  const left = days(today, input.eventDate);
  const head = `To-dos for the ${eventLine(input)}${left > 1 ? ` (${left} days to go)` : left === 1 ? " (tomorrow!)" : left === 0 ? " (today!)" : ""}:`;
  const lines = items.map((c) => `• ${c.item}: ${whenDue(c.dueDate, today)}${c.owner ? ` (${c.owner})` : ""}`);
  return [head, ...lines].join("\n");
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
