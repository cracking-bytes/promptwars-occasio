"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CURRENCIES } from "@/lib/schemas";
import { PROFILES, type ProfileId } from "@/lib/profiles";
import { type FormValues, exampleCollege, exampleWedding, validate } from "@/lib/planForm";
import { OccasionIcon } from "./OccasionIcon";

const OCCASIONS: ProfileId[] = ["indian_wedding", "wedding", "personal", "educational", "corporate", "religious_cultural", "custom"];
const STEPS = ["Occasion", "Essentials", "Details", "Review"] as const;
const STEP_FIELDS: string[][] = [["eventType"], ["eventDate", "guests", "budget", "durationDays", "endTime"], ["functions", "outstationGuests", "hamperCount"], []];

const SYMBOL: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
const fmt = (n: number, cur: string) =>
  Number.isFinite(n) && n > 0 ? new Intl.NumberFormat("en-IN", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n) : "—";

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
  const input = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[17px] text-ink placeholder:text-ink-3 transition-colors focus:border-ink";
  const lbl = "mb-2 block font-bold text-ink";

  const guestsN = Number(values.guests);
  const budgetN = Number(values.budget);
  const sym = SYMBOL[values.currency] ?? "";
  const budgetPresets = values.category.includes("wedding") ? [500000, 1000000, 2500000, 5000000] : [10000, 50000, 150000, 500000];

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
        {/* STEP 1 — occasion */}
        {step === 0 && (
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
                    className={`group flex flex-col items-start gap-2 rounded-2xl border-2 p-4 text-left transition-all ${on ? "border-ink bg-ink text-white" : "border-line bg-white hover:-translate-y-0.5 hover:border-ink/40"}`}
                  >
                    <OccasionIcon id={c} size={30} className={on ? "text-workhorse-bright" : "text-mastermind"} />
                    <span className="font-bold leading-tight">{PROFILES[c].label}</span>
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor={`${id}-type`} className={lbl}>
                Describe it in a few words
              </label>
              <input id={`${id}-type`} className={input} placeholder={`e.g. ${PROFILES[values.category].examples.split(",")[0]}`} value={values.eventType} maxLength={80} onChange={(e) => set("eventType", e.target.value)} {...aria("eventType")} />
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
        )}

        {/* STEP 2 — essentials */}
        {step === 1 && (
          <div className="rise-in space-y-7">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="display text-3xl font-extrabold outline-none">
                The essentials
              </h2>
              <p className="mt-1 text-ink-2">When, how many people, and how much you can spend.</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
              <div>
                <label htmlFor={`${id}-date`} className={lbl}>
                  {Number(values.durationDays) > 1 ? "First day" : "Date"}
                </label>
                <input id={`${id}-date`} type="date" min={today} className={input} value={values.eventDate} onChange={(e) => set("eventDate", e.target.value)} {...aria("eventDate")} />
                {err("eventDate")}
              </div>
              <div>
                <span className={lbl} id={`${id}-days-l`}>
                  How many days?
                </span>
                <Stepper labelledBy={`${id}-days-l`} value={Number(values.durationDays) || 1} min={1} max={7} onChange={(n) => set("durationDays", String(n))} />
                {err("durationDays")}
              </div>
            </div>

            <div>
              <label htmlFor={`${id}-guests`} className={lbl}>
                Guests
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input id={`${id}-guests`} type="number" inputMode="numeric" min={1} className={`${input} max-w-[10rem]`} placeholder="150" value={values.guests} onChange={(e) => set("guests", e.target.value)} {...aria("guests")} />
                {[25, 50, 100, 250, 500].map((n) => (
                  <button key={n} type="button" onClick={() => set("guests", String(n))} className={`rounded-full border px-3.5 py-2 text-sm font-bold transition-colors ${guestsN === n ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                    {n}
                  </button>
                ))}
              </div>
              {err("guests")}
            </div>

            <div>
              <label htmlFor={`${id}-budget`} className={lbl}>
                Total budget
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex max-w-xs flex-1 items-stretch overflow-hidden rounded-xl border border-line bg-white focus-within:border-ink">
                  <select aria-label="Currency" className="border-r border-line bg-paper px-3 text-[15px] font-bold" value={values.currency} onChange={(e) => set("currency", e.target.value as FormValues["currency"])}>
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {SYMBOL[c]} {c}
                      </option>
                    ))}
                  </select>
                  <input id={`${id}-budget`} type="number" inputMode="decimal" min={1} className="w-full px-4 py-3 text-[17px] outline-none" placeholder="50000" value={values.budget} onChange={(e) => set("budget", e.target.value)} {...aria("budget")} />
                </div>
                {budgetPresets.map((n) => (
                  <button key={n} type="button" onClick={() => set("budget", String(n))} className={`rounded-full border px-3.5 py-2 text-sm font-bold transition-colors ${budgetN === n ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>
                    {sym}
                    {n >= 100000 && values.currency === "INR" ? `${n / 100000}L` : n >= 1000 ? `${n / 1000}k` : n}
                  </button>
                ))}
              </div>
              {err("budget")}
              <p className="mt-2 text-sm text-ink-2" aria-live="polite">
                {guestsN > 0 && budgetN > 0 ? (
                  <>
                    That&apos;s about <strong className="text-ink">{fmt(budgetN / guestsN, values.currency)} per guest</strong>
                    {budgetN / guestsN < 100 && values.currency === "INR" ? ". Tight, but we'll plan around it and tell you what's realistic." : "."}
                  </>
                ) : (
                  "We'll work out the per-guest budget as you type."
                )}
              </p>
            </div>

            <details className="group rounded-2xl border border-line">
              <summary className="cursor-pointer list-none px-4 py-3 font-bold">
                <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden>
                  ›
                </span>
                Hours and location <span className="font-normal text-ink-3">(optional)</span>
              </summary>
              <div className="grid gap-4 px-4 pb-4 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label htmlFor={`${id}-loc`} className="mb-1 block text-sm font-bold">
                    City or venue
                  </label>
                  <input id={`${id}-loc`} className={input} placeholder="e.g. Jaipur" value={values.location} maxLength={120} onChange={(e) => set("location", e.target.value)} />
                </div>
                <div>
                  <label htmlFor={`${id}-st`} className="mb-1 block text-sm font-bold">
                    Guests arrive
                  </label>
                  <input id={`${id}-st`} type="time" className={input} value={values.startTime} onChange={(e) => set("startTime", e.target.value)} />
                </div>
                <div>
                  <label htmlFor={`${id}-et`} className="mb-1 block text-sm font-bold">
                    Ends
                  </label>
                  <input id={`${id}-et`} type="time" className={input} value={values.endTime} onChange={(e) => set("endTime", e.target.value)} {...aria("endTime")} />
                </div>
              </div>
              <div className="px-4">{err("endTime")}</div>
            </details>
          </div>
        )}

        {/* STEP 3 — occasion-specific details */}
        {step === 2 && (
          <div className="rise-in space-y-7">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="display text-3xl font-extrabold outline-none">
                {profile.fields.length ? `Make it yours` : "Anything else?"}
              </h2>
              <p className="mt-1 text-ink-2">Everything here is optional. The more you tell us, the more specific the plan.</p>
            </div>

            {has("traditions") && (
              <div>
                <label htmlFor={`${id}-trad`} className={lbl}>
                  Your traditions and style
                </label>
                <textarea id={`${id}-trad`} rows={3} className={input} maxLength={400} placeholder="In your own words: rituals you follow, food rules, anything to avoid. Customs differ, so we follow what you write." value={values.traditions} onChange={(e) => set("traditions", e.target.value)} />
              </div>
            )}

            {has("functions") && (
              <div>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold">Functions</span>
                  <span className="text-sm text-ink-3">Suggestions only. Rename, remove or add your own.</span>
                </div>
                <ul className="space-y-2">
                  {values.functions.map((f, i) => {
                    const setFn = (k: keyof typeof f, v: string) => set("functions", values.functions.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                    return (
                      <li key={i} className="grid grid-cols-2 gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1.6fr_.6fr_.8fr_1fr_auto] sm:items-end">
                        <label className="col-span-2 text-xs font-bold text-ink-2 sm:col-span-1">
                          Name
                          <input className={`${input} mt-1 py-2 text-[15px] font-bold`} value={f.name} maxLength={40} placeholder="e.g. Sangeet" onChange={(e) => setFn("name", e.target.value)} />
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Day
                          <select className={`${input} mt-1 py-2 text-[15px]`} value={f.day} onChange={(e) => setFn("day", e.target.value)}>
                            {Array.from({ length: Number(values.durationDays) || 1 }, (_, d) => (
                              <option key={d} value={String(d + 1)}>
                                Day {d + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Guests
                          <input type="number" min={1} className={`${input} mt-1 py-2 text-[15px]`} value={f.guests} placeholder={values.guests} onChange={(e) => setFn("guests", e.target.value)} />
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Budget <span className="font-normal text-ink-3">(optional)</span>
                          <input type="number" min={0} className={`${input} mt-1 py-2 text-[15px]`} value={f.budget} placeholder="auto" onChange={(e) => setFn("budget", e.target.value)} />
                        </label>
                        <button type="button" onClick={() => set("functions", values.functions.filter((_, j) => j !== i))} className="col-span-2 rounded-lg px-2 py-2 text-sm font-bold text-ink-3 hover:bg-critic-soft hover:text-critic sm:col-span-1" aria-label={`Remove ${f.name || "function"}`}>
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {err("functions")}
                <button type="button" disabled={values.functions.length >= 10} onClick={() => set("functions", [...values.functions, { name: "", day: values.durationDays || "1", guests: values.guests, budget: "" }])} className="mt-2 rounded-full border border-dashed border-ink/40 px-4 py-2 text-sm font-bold hover:border-ink">
                  + Add a function
                </button>
              </div>
            )}

            {has("accommodation") && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${id}-out`} className={lbl}>
                    Out-of-town guests needing a stay
                  </label>
                  <input id={`${id}-out`} type="number" min={0} className={input} placeholder="0" value={values.outstationGuests} onChange={(e) => set("outstationGuests", e.target.value)} {...aria("outstationGuests")} />
                  {err("outstationGuests")}
                </div>
                <Toggle label="Plan guest transport" hint="Pickups and venue shuttles" checked={values.needsTransport} onChange={(b) => set("needsTransport", b)} />
              </div>
            )}

            {has("family") && (
              <div>
                <label htmlFor={`${id}-fam`} className={lbl}>
                  Who handles what?
                </label>
                <textarea id={`${id}-fam`} rows={2} className={input} maxLength={400} placeholder="e.g. Bride's uncle: transport. Cousin Priya: decor." value={values.familyRoles} onChange={(e) => set("familyRoles", e.target.value)} />
              </div>
            )}

            {has("hampers") && (
              <div className="rounded-2xl border border-workhorse-bright/40 bg-workhorse-soft/50 p-4">
                <Toggle label="Hampers and giveaways" hint="Welcome hampers, return gifts and favours, planned and budgeted" checked={values.wantsHampers} onChange={(b) => onChange({ ...values, wantsHampers: b, hamperCount: b && !values.hamperCount ? values.guests : values.hamperCount })} />
                {values.wantsHampers && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr]">
                    <div>
                      <label htmlFor={`${id}-hc`} className="mb-1 block text-sm font-bold">
                        How many in total?
                      </label>
                      <input id={`${id}-hc`} type="number" min={0} className={input} placeholder={values.guests || "0"} value={values.hamperCount} onChange={(e) => set("hamperCount", e.target.value)} {...aria("hamperCount")} />
                      {err("hamperCount")}
                    </div>
                    <div>
                      <label htmlFor={`${id}-hn`} className="mb-1 block text-sm font-bold">
                        Who are they for, and what feels right?
                      </label>
                      <textarea id={`${id}-hn`} rows={2} maxLength={300} className={input} placeholder="e.g. Welcome hampers at hotel check-in, return gifts at the reception, sweets and dry fruits" value={values.hamperNotes} onChange={(e) => set("hamperNotes", e.target.value)} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {has("vendorPayments") && <Toggle label="Track vendor advances and balances" hint="See what's due at booking and what's left to pay" checked={values.trackVendorPayments} onChange={(b) => set("trackVendorPayments", b)} />}

            <div>
              <label htmlFor={`${id}-pref`} className={lbl}>
                Preferences or must-haves
              </label>
              <textarea id={`${id}-pref`} rows={3} className={input} maxLength={400} placeholder="Theme, dietary needs, accessibility, things to avoid…" value={values.preferences} onChange={(e) => set("preferences", e.target.value)} />
            </div>
          </div>
        )}

        {/* STEP 4 — review */}
        {step === 3 && (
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
                {values.guests || "—"} guests, {fmt(budgetN, values.currency)}
                {guestsN > 0 && budgetN > 0 && <span className="block text-sm text-ink-3">≈ {fmt(budgetN / guestsN, values.currency)} per guest</span>}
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
        )}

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

function Stepper({ value, min, max, onChange, labelledBy }: { value: number; min: number; max: number; onChange: (n: number) => void; labelledBy: string }) {
  return (
    <div className="flex items-center rounded-xl border border-line bg-white" role="group" aria-labelledby={labelledBy}>
      <button type="button" aria-label="Fewer days" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} className="px-4 py-3 text-xl font-bold disabled:text-ink-3">
        −
      </button>
      <span className="min-w-12 text-center text-[17px] font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label="More days" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} className="px-4 py-3 text-xl font-bold disabled:text-ink-3">
        +
      </button>
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-line px-4 py-3">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-ink-3">{hint}</span>
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-validator peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-mastermind after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

function Summary({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm text-ink-3">{title}</span>
        <button type="button" onClick={onEdit} className="text-sm font-bold text-mastermind hover:underline">
          Edit
        </button>
      </div>
      <div className="font-bold">{children}</div>
    </div>
  );
}
