"use client";

import { useId, useState } from "react";
import { CURRENCIES } from "@/lib/schemas";

export type FormValues = {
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
};

export const EMPTY_FORM: FormValues = {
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
};

export function exampleForm(today: string): FormValues {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 45);
  return {
    eventType: "College tech fest",
    eventDate: d.toISOString().slice(0, 10),
    budget: "150000",
    guests: "400",
    currency: "INR",
    location: "Pune, on-campus auditorium",
    durationDays: "1",
    startTime: "09:00",
    endTime: "18:00",
    preferences: "Hackathon, two workshops, a keynote and a prize ceremony. Vegetarian food.",
  };
}

const EVENT_SUGGESTIONS = ["College fest", "Technical workshop", "Birthday party", "Wedding reception", "Corporate offsite", "Community meetup"];

type Props = {
  values: FormValues;
  onChange: (v: FormValues) => void;
  onSubmit: () => void;
  onExample: () => void;
  busy: boolean;
  errors: Record<string, string>;
  today: string;
};

export function EventForm({ values, onChange, onSubmit, onExample, busy, errors, today }: Props) {
  const id = useId();
  const [showMore, setShowMore] = useState(false);
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v });
  const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-ink placeholder:text-ink-3 focus:border-mastermind disabled:opacity-60";
  const label = "mb-1 block text-sm font-bold text-ink";
  const err = (k: string) =>
    errors[k] ? (
      <p id={`${id}-${k}-err`} className="mt-1 text-sm text-critic" role="alert">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${id}-${k}-err` } : {});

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
      <div>
        <label htmlFor={`${id}-type`} className={label}>
          What are you planning?
        </label>
        <input
          id={`${id}-type`}
          list={`${id}-types`}
          className={field}
          placeholder="e.g. College fest"
          value={values.eventType}
          onChange={(e) => set("eventType", e.target.value)}
          maxLength={80}
          disabled={busy}
          required
          {...aria("eventType")}
        />
        <datalist id={`${id}-types`}>
          {EVENT_SUGGESTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        {err("eventType")}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-date`} className={label}>
            Date
          </label>
          <input
            id={`${id}-date`}
            type="date"
            className={field}
            min={today}
            value={values.eventDate}
            onChange={(e) => set("eventDate", e.target.value)}
            disabled={busy}
            required
            {...aria("eventDate")}
          />
          {err("eventDate")}
        </div>
        <div>
          <label htmlFor={`${id}-guests`} className={label}>
            Guests
          </label>
          <input
            id={`${id}-guests`}
            type="number"
            inputMode="numeric"
            min={1}
            max={100000}
            className={field}
            placeholder="150"
            value={values.guests}
            onChange={(e) => set("guests", e.target.value)}
            disabled={busy}
            required
            {...aria("guests")}
          />
          {err("guests")}
        </div>
      </div>

      <div>
        <label htmlFor={`${id}-budget`} className={label}>
          Total budget
        </label>
        <div className="flex gap-2">
          <select
            aria-label="Currency"
            className="rounded-lg border border-line bg-white px-2 py-2.5"
            value={values.currency}
            onChange={(e) => set("currency", e.target.value as FormValues["currency"])}
            disabled={busy}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input
            id={`${id}-budget`}
            type="number"
            inputMode="decimal"
            min={1}
            className={field}
            placeholder="50000"
            value={values.budget}
            onChange={(e) => set("budget", e.target.value)}
            disabled={busy}
            required
            {...aria("budget")}
          />
        </div>
        {err("budget")}
      </div>

      <div>
        <button
          type="button"
          className="text-sm font-bold text-mastermind underline-offset-4 hover:underline"
          aria-expanded={showMore}
          aria-controls={`${id}-more`}
          onClick={() => setShowMore((s) => !s)}
        >
          {showMore ? "Hide optional details" : "Add optional details (location, hours, preferences)"}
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
            <div>
              <label htmlFor={`${id}-pref`} className={label}>
                Preferences or special requirements
              </label>
              <textarea
                id={`${id}-pref`}
                rows={3}
                className={field}
                placeholder="Theme, dietary needs, accessibility, must-haves…"
                value={values.preferences}
                maxLength={400}
                onChange={(e) => set("preferences", e.target.value)}
                disabled={busy}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-ink px-4 py-3 text-base font-bold text-white transition-colors hover:bg-mastermind disabled:cursor-wait disabled:bg-ink-2"
        >
          {busy ? "Agents are planning…" : "Plan my event"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onExample}
          className="w-full rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink hover:border-ink disabled:opacity-60"
        >
          Fill in an example (400-guest college fest)
        </button>
      </div>
    </form>
  );
}
