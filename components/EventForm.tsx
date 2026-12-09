"use client";

import { useId, useState } from "react";
import { CURRENCIES } from "@/lib/schemas";
import { PROFILES, type ProfileId } from "@/lib/profiles";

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
    preferences: "Return gifts for all guests.",
  };
}

type Props = {
  values: FormValues;
  onChange: (v: FormValues) => void;
  onSubmit: () => void;
  onExample: (which: "college" | "wedding") => void;
  busy: boolean;
  errors: Record<string, string>;
  today: string;
};

const PICKER: ProfileId[] = ["indian_wedding", "wedding", "personal", "religious_cultural", "corporate", "educational", "custom"];

export function EventForm({ values, onChange, onSubmit, onExample, busy, errors, today }: Props) {
  const id = useId();
  const [showMore, setShowMore] = useState(false);
  const profile = PROFILES[values.category];
  const has = (f: (typeof profile.fields)[number]) => profile.fields.includes(f);
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v });
  const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink placeholder:text-ink-3 focus:border-mastermind disabled:opacity-60";
  const small = "w-full rounded-md border border-line bg-white px-2 py-1.5 text-sm text-ink placeholder:text-ink-3 disabled:opacity-60";
  const label = "mb-1 block text-sm font-bold text-ink";
  const err = (k: string) =>
    errors[k] ? (
      <p id={`${id}-${k}-err`} className="mt-1 text-sm text-critic" role="alert">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${id}-${k}-err` } : {});

  const pickCategory = (c: ProfileId) => {
    const p = PROFILES[c];
    const next: FormValues = { ...values, category: c };
    // Offer the profile's function suggestions only if the user hasn't started their own list.
    if (p.fields.includes("functions") && values.functions.length === 0 && p.functionPresets) {
      const days = Math.max(...p.functionPresets.map((f) => f.day));
      next.durationDays = String(Math.max(Number(values.durationDays) || 1, days));
      next.functions = p.functionPresets.map((f) => ({ name: f.name, day: String(f.day), guests: values.guests, budget: "" }));
    }
    if (!p.fields.includes("functions")) next.functions = [];
    next.trackVendorPayments = p.fields.includes("vendorPayments") ? values.trackVendorPayments || c.includes("wedding") : false;
    onChange(next);
    if (p.fields.length) setShowMore(true);
  };

  const setFn = (i: number, k: keyof FnRow, v: string) => set("functions", values.functions.map((f, j) => (j === i ? { ...f, [k]: v } : f)));
  const fnBudgetTotal = values.functions.reduce((s, f) => s + (Number(f.budget) || 0), 0);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="space-y-4"
      aria-label="Event details"
    >
      <fieldset>
        <legend className={label}>What kind of occasion?</legend>
        <div className="flex flex-wrap gap-1.5">
          {PICKER.map((c) => (
            <button
              key={c}
              type="button"
              disabled={busy}
              aria-pressed={values.category === c}
              onClick={() => pickCategory(c)}
              className={`rounded-full border px-3 py-1.5 text-sm font-bold transition-colors ${
                values.category === c ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-2 hover:border-ink hover:text-ink"
              }`}
            >
              {PROFILES[c].label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-ink-3">{profile.short}</p>
      </fieldset>

      <div>
        <label htmlFor={`${id}-type`} className={label}>
          Describe the event
        </label>
        <input id={`${id}-type`} className={field} placeholder={profile.examples} value={values.eventType} onChange={(e) => set("eventType", e.target.value)} maxLength={80} disabled={busy} required {...aria("eventType")} />
        {err("eventType")}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-date`} className={label}>
            {Number(values.durationDays) > 1 ? "First day" : "Date"}
          </label>
          <input id={`${id}-date`} type="date" className={field} min={today} value={values.eventDate} onChange={(e) => set("eventDate", e.target.value)} disabled={busy} required {...aria("eventDate")} />
          {err("eventDate")}
        </div>
        <div>
          <label htmlFor={`${id}-guests`} className={label}>
            Guests
          </label>
          <input id={`${id}-guests`} type="number" inputMode="numeric" min={1} max={100000} className={field} placeholder="150" value={values.guests} onChange={(e) => set("guests", e.target.value)} disabled={busy} required {...aria("guests")} />
          {err("guests")}
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-budget`} className={label}>
          Total budget
        </label>
        <div className="flex gap-2">
          <select aria-label="Currency" className="rounded-lg border border-line bg-white px-2 py-2.5" value={values.currency} onChange={(e) => set("currency", e.target.value as FormValues["currency"])} disabled={busy}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input id={`${id}-budget`} type="number" inputMode="decimal" min={1} className={field} placeholder="50000" value={values.budget} onChange={(e) => set("budget", e.target.value)} disabled={busy} required {...aria("budget")} />
        </div>
        {err("budget")}
      </div>

      <div>
        <button type="button" className="text-sm font-bold text-mastermind underline-offset-4 hover:underline" aria-expanded={showMore} aria-controls={`${id}-more`} onClick={() => setShowMore((s) => !s)}>
          {showMore ? "Hide optional details" : `Add optional details${profile.fields.length ? ` for ${profile.label.toLowerCase()}` : " (location, hours, preferences)"}`}
        </button>
        {showMore && (
          <div id={`${id}-more`} className="mt-3 space-y-3 rounded-xl border border-line bg-paper p-3">
            <div>
              <label htmlFor={`${id}-loc`} className={label}>
                Location
              </label>
              <input id={`${id}-loc`} className={field} placeholder="City or venue" value={values.location} maxLength={120} onChange={(e) => set("location", e.target.value)} disabled={busy} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor={`${id}-days`} className={label}>
                  Days
                </label>
                <input id={`${id}-days`} type="number" min={1} max={7} className={field} value={values.durationDays} onChange={(e) => set("durationDays", e.target.value)} disabled={busy} {...aria("durationDays")} />
              </div>
              <div>
                <label htmlFor={`${id}-start`} className={label}>
                  Starts
                </label>
                <input id={`${id}-start`} type="time" className={field} value={values.startTime} onChange={(e) => set("startTime", e.target.value)} disabled={busy} />
              </div>
              <div>
                <label htmlFor={`${id}-end`} className={label}>
                  Ends
                </label>
                <input id={`${id}-end`} type="time" className={field} value={values.endTime} onChange={(e) => set("endTime", e.target.value)} disabled={busy} {...aria("endTime")} />
              </div>
            </div>
            {err("durationDays")}
            {err("endTime")}

            {has("traditions") && (
              <div>
                <label htmlFor={`${id}-trad`} className={label}>
                  Your traditions and style
                </label>
                <textarea id={`${id}-trad`} rows={2} className={field} maxLength={400} placeholder="In your own words: rituals you follow, food rules, anything to avoid. Customs vary, so the planners follow what you write here." value={values.traditions} onChange={(e) => set("traditions", e.target.value)} disabled={busy} />
              </div>
            )}

            {has("functions") && (
              <div>
                <p className={label}>Functions</p>
                <p className="mb-2 text-xs text-ink-3">Suggestions only. Rename, remove or add your own. Each function gets its own day, guest count and (optionally) budget.</p>
                <ul className="space-y-2">
                  {values.functions.map((f, i) => (
                    <li key={i} className="rounded-lg border border-line bg-white p-2">
                      <div className="flex items-center gap-1.5">
                        <input aria-label={`Function ${i + 1} name`} placeholder="Function name" className={`${small} font-bold`} value={f.name} maxLength={40} onChange={(e) => setFn(i, "name", e.target.value)} disabled={busy} />
                        <button type="button" aria-label={`Remove ${f.name || "function"}`} className="px-1 text-lg leading-none text-ink-3 hover:text-critic" onClick={() => set("functions", values.functions.filter((_, j) => j !== i))} disabled={busy}>
                          ×
                        </button>
                      </div>
                      <div className="mt-1.5 grid grid-cols-[3.5rem_1fr_1fr] gap-1.5 text-xs text-ink-2">
                        <label>
                          Day
                          <input type="number" min={1} max={7} className={small} value={f.day} onChange={(e) => setFn(i, "day", e.target.value)} disabled={busy} />
                        </label>
                        <label>
                          Guests
                          <input type="number" min={1} className={small} value={f.guests} placeholder={values.guests || "—"} onChange={(e) => setFn(i, "guests", e.target.value)} disabled={busy} />
                        </label>
                        <label>
                          Budget
                          <input type="number" min={0} className={small} value={f.budget} placeholder="auto" onChange={(e) => setFn(i, "budget", e.target.value)} disabled={busy} />
                        </label>
                      </div>
                    </li>
                  ))}
                </ul>
                {err("functions")}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs">
                  <button
                    type="button"
                    className="font-bold text-mastermind hover:underline"
                    disabled={busy || values.functions.length >= 10}
                    onClick={() => set("functions", [...values.functions, { name: "", day: values.durationDays || "1", guests: values.guests, budget: "" }])}
                  >
                    + Add function
                  </button>
                  {fnBudgetTotal > 0 && (
                    <span className={fnBudgetTotal > Number(values.budget || 0) ? "font-bold text-critic" : "text-ink-3"}>
                      Function budgets: {fnBudgetTotal.toLocaleString("en-IN")} of {Number(values.budget || 0).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
              </div>
            )}

            {has("accommodation") && (
              <div className="grid grid-cols-2 items-end gap-2">
                <div>
                  <label htmlFor={`${id}-out`} className={label}>
                    Out-of-town guests
                  </label>
                  <input id={`${id}-out`} type="number" min={0} className={field} placeholder="0" value={values.outstationGuests} onChange={(e) => set("outstationGuests", e.target.value)} disabled={busy} {...aria("outstationGuests")} />
                </div>
                <label className="flex items-center gap-2 pb-2.5 text-sm font-bold">
                  <input type="checkbox" className="size-4 accent-[#3d3bbf]" checked={values.needsTransport} onChange={(e) => set("needsTransport", e.target.checked)} disabled={busy} />
                  Plan guest transport
                </label>
                {err("outstationGuests")}
              </div>
            )}

            {has("family") && (
              <div>
                <label htmlFor={`${id}-fam`} className={label}>
                  Who handles what? (optional)
                </label>
                <textarea id={`${id}-fam`} rows={2} className={field} maxLength={400} placeholder="e.g. Bride's uncle: transport. Cousin Priya: decor." value={values.familyRoles} onChange={(e) => set("familyRoles", e.target.value)} disabled={busy} />
              </div>
            )}

            {has("vendorPayments") && (
              <label className="flex items-center gap-2 text-sm font-bold">
                <input type="checkbox" className="size-4 accent-[#3d3bbf]" checked={values.trackVendorPayments} onChange={(e) => set("trackVendorPayments", e.target.checked)} disabled={busy} />
                Track vendor advances and outstanding balances
              </label>
            )}

            <div>
              <label htmlFor={`${id}-pref`} className={label}>
                Preferences or special requirements
              </label>
              <textarea id={`${id}-pref`} rows={2} className={field} placeholder="Theme, dietary needs, accessibility, must-haves…" value={values.preferences} maxLength={400} onChange={(e) => set("preferences", e.target.value)} disabled={busy} />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button type="submit" disabled={busy} className="w-full rounded-xl bg-ink px-4 py-3 text-base font-bold text-white transition-colors hover:bg-mastermind disabled:cursor-wait disabled:bg-ink-2">
          {busy ? "Agents are planning…" : "Plan my event"}
        </button>
        <p className="pt-1 text-center text-xs text-ink-3">Or load an example to see how planning adapts:</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={busy} onClick={() => { onExample("college"); setShowMore(false); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-bold text-ink hover:border-ink disabled:opacity-60">
            College tech fest
            <span className="block text-xs font-normal text-ink-3">1 day · 400 guests</span>
          </button>
          <button type="button" disabled={busy} onClick={() => { onExample("wedding"); setShowMore(true); }} className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-bold text-ink hover:border-ink disabled:opacity-60">
            Indian wedding
            <span className="block text-xs font-normal text-ink-3">3 days · 5 functions</span>
          </button>
        </div>
      </div>
    </form>
  );
}
