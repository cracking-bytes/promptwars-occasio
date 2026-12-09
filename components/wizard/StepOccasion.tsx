"use client";

import { PROFILES, type ProfileId } from "@/lib/profiles";
import { OccasionIcon } from "../OccasionIcon";
import { inputClass, labelClass } from "./fields";
import type { StepProps } from "./types";

export function StepOccasion(props: StepProps) {
  const { id, values, set, err, aria, headingRef, pickOccasion, loadExample } = props;
  const OCCASIONS: ProfileId[] = ["indian_wedding", "wedding", "personal", "educational", "corporate", "religious_cultural", "custom"];
  return (
          <div className="rise-in space-y-6">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="display text-3xl font-extrabold outline-none">
                What are you celebrating?
              </h2>
              <p className="mt-1 text-ink-2">Each occasion loads its own planning know-how.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="radiogroup" aria-label="Occasion">
              {OCCASIONS.map((c) => {
                const on = values.category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pickOccasion(c)}
                    className={`group flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-[transform,border-color,background-color,box-shadow] ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:-translate-y-0.5 hover:border-ink/40"}`}
                  >
                    <OccasionIcon id={c} size={30} className={on ? "text-workhorse-bright" : "text-mastermind"} />
                    <span className="font-bold leading-tight">{PROFILES[c].label}</span>
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor={`${id}-type`} className={labelClass}>
                Describe it in a few words
              </label>
              <input id={`${id}-type`} className={inputClass} placeholder={`e.g. ${PROFILES[values.category].examples.split(",")[0]}`} value={values.eventType} maxLength={80} onChange={(e) => set("eventType", e.target.value)} {...aria("eventType")} />
              {err("eventType")}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-paper px-4 py-3 text-sm">
              <span className="text-ink-2">Just exploring? Load an example:</span>
              <button type="button" onClick={() => loadExample("wedding")} className="rounded-full border border-line bg-white px-3 py-1.5 font-bold hover:border-ink">
                3-day Indian wedding
              </button>
              <button type="button" onClick={() => loadExample("college")} className="rounded-full border border-line bg-white px-3 py-1.5 font-bold hover:border-ink">
                College tech fest
              </button>
            </div>
          </div>
  );
}
