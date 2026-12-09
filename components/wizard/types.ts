import type { RefObject } from "react";
import type { FormValues } from "@/lib/planForm";
import type { EventProfile, ProfileId } from "@/lib/profiles";

/** Everything a wizard step needs from the wizard (state lives in PlanWizard). */
export type StepProps = {
  id: string;
  values: FormValues;
  onChange: (v: FormValues) => void;
  set: <K extends keyof FormValues>(k: K, v: FormValues[K]) => void;
  today: string;
  errors: Record<string, string>;
  err: (k: string) => React.ReactNode;
  aria: (k: string) => { "aria-invalid"?: true; "aria-describedby"?: string };
  headingRef: RefObject<HTMLHeadingElement | null>;
  profile: EventProfile;
  has: (f: EventProfile["fields"][number]) => boolean;
  pickOccasion: (c: ProfileId) => void;
  loadExample: (w: "college" | "wedding") => void;
  setStep: (n: number) => void;
};
