import { describe, expect, it } from "vitest";
import { digestText, dueSoon, toRemind, reminderText, whatsappUrl, whenDue } from "@/lib/reminders";
import type { ChecklistItem } from "@/lib/schemas";
import { festInput } from "./fixtures";

const item = (id: string, dueDate: string, owner = "Asha"): ChecklistItem => ({ id, taskId: "T1", item: `Task ${id}`, priority: "high", owner, dueDate });
const input = { ...festInput, eventType: "Asha's wedding", eventDate: "2026-12-30" };
const TODAY = "2026-12-16";

describe("WhatsApp reminders", () => {
  it("describes when something is due", () => {
    expect(whenDue("2026-12-16", TODAY)).toBe("today");
    expect(whenDue("2026-12-17", TODAY)).toBe("tomorrow");
    expect(whenDue("2026-12-21", TODAY)).toBe("in 5 days");
    expect(whenDue("2026-12-15", TODAY)).toBe("1 day overdue");
    expect(whenDue("2026-12-10", TODAY)).toBe("6 days overdue");
  });

  it("picks open items that are overdue or due this week, soonest first", () => {
    const items = [item("C3", "2026-12-22"), item("C1", "2026-12-10"), item("C2", "2026-12-28"), item("C4", "2026-12-18")];
    expect(dueSoon(items, {}, TODAY).map((c) => c.id)).toEqual(["C1", "C4", "C3"]);
    expect(dueSoon(items, { C1: true }, TODAY).map((c) => c.id)).toEqual(["C4", "C3"]);
  });

  it("falls back to the next open to-dos when nothing is due this week", () => {
    const items = [item("C3", "2027-01-22"), item("C1", "2027-01-10"), item("C2", "2027-01-28")];
    expect(toRemind(items, { C1: true }, TODAY, 1)).toEqual({ items: [items[0]], thisWeek: false });
    expect(toRemind([...items, item("C9", "2026-12-17")], {}, TODAY).thisWeek).toBe(true);
    expect(toRemind(items, { C1: true, C2: true, C3: true }, TODAY).items).toEqual([]);
  });

  it("writes a single reminder and a weekly digest", () => {
    const one = reminderText(item("C1", "2026-12-18"), input, TODAY);
    expect(one).toContain("Asha's wedding");
    expect(one).toContain("*Task C1*");
    expect(one).toContain("in 2 days");
    expect(one).toContain("owner: Asha");
    const digest = digestText([item("C1", "2026-12-15", ""), item("C2", "2026-12-18")], input, TODAY);
    expect(digest.split("\n")).toEqual([
      expect.stringContaining("14 days to go"),
      "• Task C1: 1 day overdue",
      "• Task C2: in 2 days (Asha)",
    ]);
  });

  it("links to WhatsApp with the text encoded and no phone number", () => {
    const url = whatsappUrl("Hi & bye\n*bold*");
    expect(url).toBe("https://wa.me/?text=Hi%20%26%20bye%0A*bold*");
  });
});
