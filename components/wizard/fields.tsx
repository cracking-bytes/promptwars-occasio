"use client";

/** Shared wizard field styles and small controls. */
export const inputClass = "w-full rounded-xl border border-line bg-white px-4 py-3 text-[17px] text-ink placeholder:text-ink-3 transition-colors focus:border-ink";
export const labelClass = "mb-2 block font-bold text-ink";

export const CURRENCY_SYMBOL: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };
export const formatMoney = (n: number, cur: string) =>
  Number.isFinite(n) && n > 0 ? new Intl.NumberFormat("en-IN", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n) : "—";

export function Stepper({ value, min, max, onChange, labelledBy }: { value: number; min: number; max: number; onChange: (n: number) => void; labelledBy: string }) {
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

export function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (b: boolean) => void }) {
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

export function Summary({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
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
