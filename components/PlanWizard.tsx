"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PROFILES, type ProfileId } from "@/lib/profiles";
import { type FormValues, exampleCollege, exampleWedding, validate } from "@/lib/planForm";
import type { StepProps } from "./wizard/types";
import { StepOccasion } from "./wizard/StepOccasion";
import { StepEssentials } from "./wizard/StepEssentials";
import { StepDetails } from "./wizard/StepDetails";
import { StepReview } from "./wizard/StepReview";

const STEPS = ["Occasion", "Essentials", "Details", "Review"] as const;
const STEP_FIELDS: string[][] = [["eventType"], ["eventDate", "guests", "budget", "durationDays", "endTime"], ["functions", "outstationGuests", "hamperCount"], []];


type Props = {
  values: FormValues;
  onChange: (v: FormValues) => void;
  onSubmit: () => void;
  today: string;
  serverErrors: Record<string, string>;
  /** Start on a later step (e.g. Review when an example was loaded from a link). */
  initialStep?: number;
};

export function PlanWizard({ values, onChange, onSubmit, today, serverErrors, initialStep = 0 }: Props) {
  const id = useId();
  const [step, setStep] = useState(initialStep);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const profile = PROFILES[values.category];
  const set = <K extends keyof FormValues>(k: K, v: FormValues[K]) => onChange({ ...values, [k]: v });
  const has = (f: (typeof profile.fields)[number]) => profile.fields.includes(f);

  // server-side validation errors send the user back to the step that owns the field
  useEffect(() => {
    const keys = Object.keys(serverErrors);
    if (!keys.length) return;
    setErrors(serverErrors);
    const s = STEP_FIELDS.findIndex((fs) => fs.some((f) => keys.includes(f)));
    if (s >= 0) setStep(s);
  }, [serverErrors]);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  const check = (s: number) => {
    const all = validate(values, today);
    const mine = Object.fromEntries(Object.entries(all).filter(([k]) => STEP_FIELDS.slice(0, s + 1).flat().includes(k)));
    setErrors(mine);
    return Object.keys(mine).length === 0;
  };
  const next = () => {
    if (!check(step)) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };
  const back = () => setStep((s) => Math.max(0, s - 1));
  const submit = () => {
    const all = validate(values, today);
    setErrors(all);
    if (Object.keys(all).length) {
      const s = STEP_FIELDS.findIndex((fs) => fs.some((f) => f in all));
      setStep(s >= 0 ? s : 0);
      return;
    }
    onSubmit();
  };

  const pickOccasion = (c: ProfileId) => {
    const p = PROFILES[c];
    const v: FormValues = { ...values, category: c };
    if (p.fields.includes("functions") && p.functionPresets && values.functions.length === 0) {
      const days = Math.max(...p.functionPresets.map((f) => f.day));
      v.durationDays = String(Math.max(Number(values.durationDays) || 1, days));
      v.functions = p.functionPresets.map((f) => ({ name: f.name, day: String(f.day), guests: values.guests, budget: "" }));
    }
    if (!p.fields.includes("functions")) v.functions = [];
    v.trackVendorPayments = p.fields.includes("vendorPayments") && c.includes("wedding");
    if (!p.fields.includes("hampers")) v.wantsHampers = false;
    onChange(v);
  };
  const loadExample = (w: "college" | "wedding") => {
    onChange(w === "wedding" ? exampleWedding(today) : exampleCollege(today));
    setErrors({});
    setStep(3);
  };

  const err = (k: string) =>
    errors[k] ? (
      <p id={`${id}-${k}-e`} role="alert" className="mt-1.5 text-sm font-bold text-critic">
        {errors[k]}
      </p>
    ) : null;
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${id}-${k}-e` } : {});

  const stepProps: StepProps = { id, values, onChange, set, today, errors, err, aria, headingRef, profile, has, pickOccasion, loadExample, setStep };

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(26,28,41,.05),0_24px_48px_-28px_rgba(26,28,41,.25)]">
      {/* progress */}
      <div className="border-b border-line bg-paper/60 px-5 py-4 sm:px-8">
        <ol className="flex items-center gap-2" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => (i < step || (i > step && check(step) && i === step + 1) ? setStep(i) : undefined)}
                disabled={i > step + 1}
                aria-current={i === step ? "step" : undefined}
                className={`flex items-center gap-2 text-sm font-bold ${i === step ? "text-ink" : i < step ? "text-validator" : "text-ink-3"}`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs ${i === step ? "bg-ink text-white" : i < step ? "bg-validator text-white" : "border border-line bg-white"}`}>
                  {i < step ? "✓" : i + 1}
                </span>
                <span className="hidden sm:inline">{s}</span>
              </button>
              {i < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded ${i < step ? "bg-validator" : "bg-line"}`} aria-hidden />}
            </li>
          ))}
        </ol>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) next();
          else submit();
        }}
        className="px-5 py-6 sm:px-8 sm:py-8"
      >
        {step === 0 && <StepOccasion {...stepProps} />}
        {step === 1 && <StepEssentials {...stepProps} />}
        {step === 2 && <StepDetails {...stepProps} />}
        {step === 3 && <StepReview {...stepProps} />}

        {/* nav */}
        <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
          {step > 0 ? (
            <button type="button" onClick={back} className="rounded-full px-4 py-2.5 font-bold text-ink-2 hover:bg-paper hover:text-ink">
              Back
            </button>
          ) : (
            <span />
          )}
          {step < 3 ? (
            <button type="submit" className="rounded-full bg-ink px-6 py-3 font-bold text-white transition-colors hover:bg-mastermind">
              {step === 2 ? "Review" : "Continue"}
            </button>
          ) : (
            <button type="submit" className="rounded-full bg-mastermind px-7 py-3.5 text-lg font-bold text-white shadow-[0_10px_24px_-10px_rgba(61,59,191,.7)] transition-colors hover:bg-ink">
              Plan my event
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
