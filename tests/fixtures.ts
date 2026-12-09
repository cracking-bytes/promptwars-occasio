import { EventInputSchema, EventPlanSchema, type EventInput, type EventPlan, type Task, type TaskPlan } from "@/lib/schemas";

export const TODAY = "2026-12-09";

export const festInput: EventInput = EventInputSchema.parse({
  eventType: "College tech fest",
  eventDate: "2027-01-20",
  budget: 200000,
  guests: 500,
  currency: "INR",
  location: "Pune",
  durationDays: 1,
  startTime: "09:00",
  endTime: "18:00",
  preferences: "",
});

export const tasks: Task[] = [
  { id: "T1", title: "Venue & logistics", category: "logistics", description: "Book venue", deliverables: ["venue"], dependsOn: [], constraints: [] },
  { id: "T2", title: "Budget allocation", category: "budget", description: "Split budget", deliverables: ["budget"], dependsOn: ["T1"], constraints: [] },
  { id: "T3", title: "Event schedule", category: "schedule", description: "Timeline", deliverables: ["schedule"], dependsOn: ["T1"], constraints: [] },
  { id: "T4", title: "Prep checklist", category: "checklist", description: "Checklist", deliverables: ["checklist"], dependsOn: ["T2", "T3"], constraints: [] },
];

export const taskPlan: TaskPlan = {
  eventSummary: "One-day college tech fest for 500 guests.",
  keyRequirements: ["Stay within ₹2,00,000"],
  tasks,
};

export function goodPlan(): EventPlan {
  return EventPlanSchema.parse({
    schedule: [
      { id: "S1", taskId: "T3", day: 1, start: "09:00", end: "10:00", title: "Opening ceremony", details: "", location: "Main hall", exclusive: true },
      { id: "S2", taskId: "T3", day: 1, start: "10:00", end: "13:00", title: "Hackathon", details: "", location: "Labs", exclusive: false },
      { id: "S3", taskId: "T3", day: 1, start: "10:30", end: "12:00", title: "Workshop", details: "", location: "Room 2", exclusive: false },
      { id: "S4", taskId: "T3", day: 1, start: "16:00", end: "17:30", title: "Prize ceremony", details: "", location: "Main hall", exclusive: true },
    ],
    budget: {
      lines: [
        { id: "B1", taskId: "T1", category: "Venue", item: "Auditorium & AV", amount: 60000, basis: "" },
        { id: "B2", taskId: "T2", category: "Food", item: "Lunch & snacks", amount: 90000, basis: "₹180 × 500" },
        { id: "B3", taskId: "T2", category: "Prizes", item: "Prize pool", amount: 30000, basis: "" },
      ],
      contingency: 15000,
    },
    checklist: [
      { id: "C1", taskId: "T4", item: "Confirm venue booking", priority: "high", owner: "Lead", dueDate: "2026-12-20" },
      { id: "C2", taskId: "T1", item: "Arrange AV", priority: "medium", owner: "Tech", dueDate: "2027-01-15" },
    ],
    risks: [{ id: "R1", taskId: "T1", risk: "Power cut", likelihood: "low", impact: "high", mitigation: "Generator" }],
    assumptions: ["Venue is on campus"],
  });
}
