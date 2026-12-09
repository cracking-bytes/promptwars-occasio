import { CURRENCIES } from "./schemas";
import type { ProfileId } from "./profiles";

export type FnRow = { name: string; day: string; guests: string; budget: string };

export type FormValues = {
  category: ProfileId;
  eventType: string;
  eventDate: string;
  budget: string;
  guests: string;
  currency: (typeof CURRENCIES)[number];
  location: string;
  durationDays: string;
  startTime: string;
  endTime: string;
  preferences: string;
  traditions: string;
  functions: FnRow[];
  outstationGuests: string;
  needsTransport: boolean;
  familyRoles: string;
  trackVendorPayments: boolean;
  wantsHampers: boolean;
  hamperCount: string;
  hamperNotes: string;
};

export const EMPTY_FORM: FormValues = {
  category: "educational",
  eventType: "",
  eventDate: "",
  budget: "",
  guests: "",
  currency: "INR",
  location: "",
  durationDays: "1",
  startTime: "10:00",
  endTime: "18:00",
  preferences: "",
  traditions: "",
  functions: [],
  outstationGuests: "",
  needsTransport: false,
  familyRoles: "",
  trackVendorPayments: false,
  wantsHampers: false,
  hamperCount: "",
  hamperNotes: "",
};

const plusDays = (today: string, n: number) => {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function exampleCollege(today: string): FormValues {
  return {
    ...EMPTY_FORM,
    category: "educational",
    eventType: "College tech fest",
    eventDate: plusDays(today, 45),
    budget: "150000",
    guests: "400",
    location: "Pune, on-campus auditorium",
    startTime: "09:00",
    endTime: "18:00",
    preferences: "Hackathon, two workshops, a keynote and a prize ceremony. Vegetarian food.",
  };
}

export function exampleWedding(today: string): FormValues {
  return {
    ...EMPTY_FORM,
    category: "indian_wedding",
    eventType: "Wedding (Punjabi groom, Gujarati bride)",
    eventDate: plusDays(today, 65),
    budget: "2500000",
    guests: "350",
    location: "Jaipur",
    durationDays: "3",
    startTime: "10:00",
    endTime: "23:00",
    traditions: "Gujarati pheras on the morning of day 3; Punjabi-style sangeet with a DJ; vegetarian food only; no alcohol at the ceremony.",
    functions: [
      { name: "Mehendi", day: "1", guests: "120", budget: "250000" },
      { name: "Haldi", day: "2", guests: "80", budget: "120000" },
      { name: "Sangeet", day: "2", guests: "250", budget: "450000" },
      { name: "Wedding ceremony", day: "3", guests: "350", budget: "900000" },
      { name: "Reception", day: "3", guests: "350", budget: "500000" },
    ],
    outstationGuests: "140",
    needsTransport: true,
    familyRoles: "Bride's uncle Rajesh: transport. Groom's sister Simran: sangeet. Bride's mother: rituals and return gifts.",
    trackVendorPayments: true,
    wantsHampers: true,
    hamperCount: "350",
    hamperNotes: "Welcome hampers for the 140 out-of-town guests at check-in; return gifts for everyone at the reception. Sweets and dry fruits, eco-friendly packaging.",
    preferences: "",
  };
}


export function validate(v: FormValues, today: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (v.eventType.trim().length < 2) e.eventType = "Tell us what kind of event it is.";
  if (!v.eventDate) e.eventDate = "Pick a date.";
  else if (v.eventDate < today) e.eventDate = "Pick today or a future date.";
  const b = Number(v.budget);
  if (!v.budget || !Number.isFinite(b) || b <= 0) e.budget = "Enter a budget greater than 0.";
  else if (b > 1e9) e.budget = "That budget is too large for this planner.";
  const g = Number(v.guests);
  if (!v.guests || !Number.isInteger(g) || g < 1) e.guests = "Enter a whole number of guests (1 or more).";
  else if (g > 100000) e.guests = "Up to 100,000 guests are supported.";
  const d = Number(v.durationDays);
  if (!Number.isInteger(d) || d < 1 || d > 7) e.durationDays = "Duration must be 1–7 days.";
  if (v.endTime <= v.startTime) e.endTime = "End time must be after start time.";
  const names = new Set<string>();
  let fnBudget = 0;
  for (const f of v.functions) {
    const fd = Number(f.day);
    if (!f.name.trim()) e.functions = "Give every function a name, or remove empty rows.";
    else if (names.has(f.name.trim().toLowerCase())) e.functions = `"${f.name}" is listed twice.`;
    else if (!Number.isInteger(fd) || fd < 1 || fd > d) e.functions = `"${f.name}" must be on a day between 1 and ${d}.`;
    else if (f.guests && Number(f.guests) > g) e.functions = `"${f.name}" can't have more guests than the total.`;
    names.add(f.name.trim().toLowerCase());
    fnBudget += Number(f.budget) || 0;
  }
  if (fnBudget > b) e.functions = "Function budgets add up to more than the total budget.";
  if (v.outstationGuests && Number(v.outstationGuests) > g) e.outstationGuests = "Can't exceed total guests.";
  if (v.wantsHampers && v.hamperCount && (!Number.isInteger(Number(v.hamperCount)) || Number(v.hamperCount) < 0)) e.hamperCount = "Enter a whole number of hampers.";
  return e;
}

/** Convert form strings into the API payload. */
export function toPayload(form: FormValues) {
  return {
    eventType: form.eventType.trim(),
    eventDate: form.eventDate,
    budget: Number(form.budget),
    guests: Number(form.guests),
    currency: form.currency,
    location: form.location.trim(),
    durationDays: Number(form.durationDays),
    startTime: form.startTime,
    endTime: form.endTime,
    preferences: form.preferences.trim(),
    category: form.category,
    traditions: form.traditions.trim(),
    functions: form.functions.map((f) => ({
      name: f.name.trim(),
      day: Number(f.day),
      guests: Number(f.guests) || Number(form.guests),
      ...(f.budget ? { budget: Number(f.budget) } : {}),
    })),
    outstationGuests: Number(form.outstationGuests) || 0,
    needsTransport: form.needsTransport,
    familyRoles: form.familyRoles.trim(),
    trackVendorPayments: form.trackVendorPayments,
    wantsHampers: form.wantsHampers,
    hamperCount: form.wantsHampers ? Number(form.hamperCount) || 0 : 0,
    hamperNotes: form.wantsHampers ? form.hamperNotes.trim() : "",
  };
}
