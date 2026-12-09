"use client";

import { Toggle, inputClass, labelClass } from "./fields";
import type { StepProps } from "./types";

export function StepDetails(props: StepProps) {
  const { id, values, onChange, set, err, aria, headingRef, profile, has } = props;
  return (
          <div className="rise-in space-y-7">
            <div>
              <h2 ref={headingRef} tabIndex={-1} className="display text-3xl font-extrabold outline-none">
                {profile.fields.length ? `Make it yours` : "Anything else?"}
              </h2>
              <p className="mt-1 text-ink-2">Everything here is optional. The more you tell us, the more specific the plan.</p>
            </div>

            {has("traditions") && (
              <div>
                <label htmlFor={`${id}-trad`} className={labelClass}>
                  Your traditions and style
                </label>
                <textarea id={`${id}-trad`} rows={3} className={inputClass} maxLength={400} placeholder="In your own words: rituals you follow, food rules, anything to avoid. Customs differ, so we follow what you write." value={values.traditions} onChange={(e) => set("traditions", e.target.value)} />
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
                          <input className={`${inputClass} mt-1 py-2 text-[15px] font-bold`} value={f.name} maxLength={40} placeholder="e.g. Sangeet" onChange={(e) => setFn("name", e.target.value)} />
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Day
                          <select className={`${inputClass} mt-1 py-2 text-[15px]`} value={f.day} onChange={(e) => setFn("day", e.target.value)}>
                            {Array.from({ length: Number(values.durationDays) || 1 }, (_, d) => (
                              <option key={d} value={String(d + 1)}>
                                Day {d + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Guests
                          <input type="number" min={1} className={`${inputClass} mt-1 py-2 text-[15px]`} value={f.guests} placeholder={values.guests} onChange={(e) => setFn("guests", e.target.value)} />
                        </label>
                        <label className="text-xs font-bold text-ink-2">
                          Budget <span className="font-normal text-ink-3">(optional)</span>
                          <input type="number" min={0} className={`${inputClass} mt-1 py-2 text-[15px]`} value={f.budget} placeholder="auto" onChange={(e) => setFn("budget", e.target.value)} />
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
                  <label htmlFor={`${id}-out`} className={labelClass}>
                    Out-of-town guests needing a stay
                  </label>
                  <input id={`${id}-out`} type="number" min={0} className={inputClass} placeholder="0" value={values.outstationGuests} onChange={(e) => set("outstationGuests", e.target.value)} {...aria("outstationGuests")} />
                  {err("outstationGuests")}
                </div>
                <Toggle label="Plan guest transport" hint="Pickups and venue shuttles" checked={values.needsTransport} onChange={(b) => set("needsTransport", b)} />
              </div>
            )}

            {has("family") && (
              <div>
                <label htmlFor={`${id}-fam`} className={labelClass}>
                  Who handles what?
                </label>
                <textarea id={`${id}-fam`} rows={2} className={inputClass} maxLength={400} placeholder="e.g. Bride's uncle: transport. Cousin Priya: decor." value={values.familyRoles} onChange={(e) => set("familyRoles", e.target.value)} />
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
                      <input id={`${id}-hc`} type="number" min={0} className={inputClass} placeholder={values.guests || "0"} value={values.hamperCount} onChange={(e) => set("hamperCount", e.target.value)} {...aria("hamperCount")} />
                      {err("hamperCount")}
                    </div>
                    <div>
                      <label htmlFor={`${id}-hn`} className="mb-1 block text-sm font-bold">
                        Who are they for, and what feels right?
                      </label>
                      <textarea id={`${id}-hn`} rows={2} maxLength={300} className={inputClass} placeholder="e.g. Welcome hampers at hotel check-in, return gifts at the reception, sweets and dry fruits" value={values.hamperNotes} onChange={(e) => set("hamperNotes", e.target.value)} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {has("vendorPayments") && <Toggle label="Track vendor advances and balances" hint="See what's due at booking and what's left to pay" checked={values.trackVendorPayments} onChange={(b) => set("trackVendorPayments", b)} />}

            <div>
              <label htmlFor={`${id}-pref`} className={labelClass}>
                Preferences or must-haves
              </label>
              <textarea id={`${id}-pref`} rows={3} className={inputClass} maxLength={400} placeholder="Theme, dietary needs, accessibility, things to avoid…" value={values.preferences} onChange={(e) => set("preferences", e.target.value)} />
            </div>
          </div>
  );
}
