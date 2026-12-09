"use client";

import { PROFILES } from "@/lib/profiles";
import { OccasionIcon } from "../OccasionIcon";
import { Summary, formatMoney } from "./fields";
import type { StepProps } from "./types";

export function StepReview(props: StepProps) {
  const { values, errors, headingRef, setStep } = props;
  const guestsN = Number(values.guests);
  const budgetN = Number(values.budget);
  return (
          <div className="rise-in space-y-6">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="display text-3xl font-extrabold outline-none">
                Ready to plan?
              </h2>
              <p className="mt-1 text-ink-2">Check the details. You can change anything after you see the plan, too.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Summary title="Occasion" onEdit={() => setStep(0)}>
                <span className="flex items-center gap-2">
                  <OccasionIcon id={values.category} size={22} className="text-mastermind" />
                  {values.eventType || PROFILES[values.category].label}
                </span>
              </Summary>
              <Summary title="When" onEdit={() => setStep(1)}>
                {values.eventDate
                  ? new Date(values.eventDate + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" })
                  : "—"}
                {Number(values.durationDays) > 1 ? `, ${values.durationDays} days` : ""}
                <span className="block text-sm text-ink-3">
                  {values.startTime}–{values.endTime}
                  {values.location ? `, ${values.location}` : ""}
                </span>
              </Summary>
              <Summary title="Guests and budget" onEdit={() => setStep(1)}>
                {values.guests || "—"} guests, {formatMoney(budgetN, values.currency)}
                {guestsN > 0 && budgetN > 0 && <span className="block text-sm text-ink-3">≈ {formatMoney(budgetN / guestsN, values.currency)} per guest</span>}
              </Summary>
              <Summary title="Details" onEdit={() => setStep(2)}>
                {[
                  values.functions.length ? `${values.functions.length} functions` : "",
                  values.traditions ? "traditions noted" : "",
                  Number(values.outstationGuests) ? `${values.outstationGuests} need a stay` : "",
                  values.needsTransport ? "transport" : "",
                  values.trackVendorPayments ? "vendor payments" : "",
                  values.wantsHampers ? `${values.hamperCount || "some"} hampers` : "",
                  values.preferences ? "preferences noted" : "",
                ]
                  .filter(Boolean)
                  .join(", ") || <span className="text-ink-3">None added</span>}
              </Summary>
            </div>
            {Object.keys(errors).length > 0 && (
              <p role="alert" className="rounded-xl bg-critic-soft px-4 py-3 text-sm font-bold text-critic">
                Some details need fixing: {Object.values(errors)[0]}
              </p>
            )}
          </div>
  );
}
