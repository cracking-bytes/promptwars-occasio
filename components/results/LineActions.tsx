"use client";

import { useId, useState } from "react";
import type { BudgetLine, PlanResult } from "@/lib/schemas";
import { type PlanEdits, type Quote, listedAmount, swapOptions } from "@/lib/planEdits";
import { fmtMoney } from "@/lib/validators";
import { todayIST } from "@/lib/today";

export type EditControl = { edits: PlanEdits; setEdits: (e: PlanEdits) => void; base: PlanResult };

export function QuotedBadge({ q, currency }: { q: Quote; currency: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-mastermind-soft px-2 py-0.5 text-xs font-bold text-mastermind ring-1 ring-mastermind/30" title="A real quote you received and entered. Code uses it instead of any estimate or listing.">
      <span aria-hidden>★</span>
      <span className="truncate">
        Quoted: {fmtMoney(q.amount, currency)}
        {q.vendor ? ` by ${q.vendor}` : ""} · {q.date}
      </span>
    </span>
  );
}

/** Per-line controls in the Budget table: swap to another verified listing, and record a quote. */
export function LineActions({ line, r, ctl }: { line: BudgetLine; r: PlanResult; ctl: EditControl }) {
  const id = useId();
  const baseLine = ctl.base.plan.budget.lines.find((l) => l.id === line.id) ?? line;
  const vendors = ctl.base.sourcing?.vendors ?? [];
  const options = swapOptions(baseLine, vendors);
  const quote = ctl.edits.quotes[line.id];
  const swapped = ctl.edits.swaps[line.id];
  const [open, setOpen] = useState(false);
  const current = vendors.find((v) => v.id === (swapped ?? baseLine.sourceId));
  const [amount, setAmount] = useState(String(quote?.amount ?? ""));
  const [vendor, setVendor] = useState(quote?.vendor ?? current?.name ?? "");
  const m = (n: number) => fmtMoney(n, r.input.currency);

  const setSwap = (vendorId: string) => {
    const swaps = { ...ctl.edits.swaps };
    if (vendorId) swaps[line.id] = vendorId;
    else delete swaps[line.id];
    ctl.setEdits({ ...ctl.edits, swaps });
  };
  const saveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(amount.replace(/[^\d.]/g, "")));
    if (!(n > 0)) return;
    ctl.setEdits({ ...ctl.edits, quotes: { ...ctl.edits.quotes, [line.id]: { amount: n, vendor: vendor.trim().slice(0, 80), date: todayIST() } } });
    setOpen(false);
  };
  const removeQuote = () => {
    const quotes = { ...ctl.edits.quotes };
    delete quotes[line.id];
    ctl.setEdits({ ...ctl.edits, quotes });
  };

  return (
    <div className="no-print mt-2 flex flex-wrap items-center gap-2">
      {options.length > 0 && !quote && (
        <label className="block min-w-0 text-xs">
          <span className="sr-only">Swap the vendor for {line.item}</span>
          <select className="w-full max-w-[15rem] truncate rounded-lg border border-line bg-paper px-2 py-1 text-xs" value={swapped ?? ""} onChange={(e) => setSwap(e.target.value)}>
            <option value="">{swapped ? "Undo swap (back to the plan)" : "Swap vendor…"}</option>
            {options.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name.slice(0, 34)} · {m(listedAmount(v, baseLine, r.input, vendors.find((x) => x.id === baseLine.sourceId)).amount)}
                {v.live ? " (live)" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {quote ? (
        <button type="button" onClick={removeQuote} className="rounded-lg border border-line px-2 py-1 text-xs font-bold hover:border-ink">
          Remove quote
        </button>
      ) : (
        <button type="button" aria-expanded={open} aria-controls={`${id}-q`} onClick={() => setOpen(!open)} className="rounded-lg border border-line px-2 py-1 text-xs font-bold hover:border-ink">
          {open ? "Cancel" : "Add quote"}
        </button>
      )}
      {open && !quote && (
        <form id={`${id}-q`} onSubmit={saveQuote} className="flex w-full flex-wrap items-end gap-2 rounded-lg bg-paper p-2 ring-1 ring-line">
          <label className="text-xs">
            <span className="block font-bold">Quoted amount ({r.input.currency})</span>
            <input required inputMode="numeric" className="mt-0.5 w-32 rounded-md border border-line bg-white px-2 py-1 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(line.amount)} />
          </label>
          <label className="min-w-0 flex-1 text-xs">
            <span className="block font-bold">From</span>
            <input className="mt-0.5 w-full min-w-[8rem] rounded-md border border-line bg-white px-2 py-1 text-sm" value={vendor} maxLength={80} onChange={(e) => setVendor(e.target.value)} placeholder="Vendor name" />
          </label>
          <button type="submit" className="rounded-md bg-ink px-3 py-1.5 text-xs font-bold text-paper">
            Save quote
          </button>
        </form>
      )}
    </div>
  );
}
