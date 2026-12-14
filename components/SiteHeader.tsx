"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "./Logo";
import { useMode } from "@/lib/useMode";

const NAV = [
  { href: "/occasions", label: "Occasions" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/team", label: "Built by" },
];

/** Marketing header: sits transparent over the hero, then tucks into a floating glass bar once the page scrolls. */
export function SiteHeader() {
  const path = usePathname();
  const [mode, setMode] = useMode();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const floating = scrolled || open;

  return (
    <>
    <header className="no-print sticky [--color-white:#ffffff] top-0 z-30 h-[76px] px-3 sm:px-5">
      <div
        data-scrolled={floating}
        className={`site-bar mx-auto flex items-center justify-between gap-3 px-3 sm:px-4 ${floating ? "mt-3 max-w-5xl rounded-[1.4rem] py-2" : "mt-0 max-w-7xl rounded-none py-4"}`}
      >
        <Link href="/" className="group flex items-center gap-2.5 rounded-xl pr-1">
          <LogoMark size={34} className="transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-105" />
          <span className="display text-[1.45rem] font-bold leading-none text-ink">Occasio</span>
          <span className="sr-only">home, version</span>
          <span className="rounded-full bg-[#ffd9a8] px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-[#1a1530]">2.0</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center md:flex">
          {NAV.map((n) => {
            const active = path === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`group relative rounded-lg px-3.5 py-2 text-[15px] font-semibold transition-colors ${active ? "text-ink" : "text-ink-2 hover:text-ink"}`}
              >
                {n.label}
                <span
                  aria-hidden
                  className={`absolute inset-x-3.5 bottom-1 h-px origin-left bg-gradient-to-r from-[#ffd9a8] via-[#ff5fa2] to-[#5b8cff] transition-transform duration-300 ${active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div role="radiogroup" aria-label="View mode" className="hidden rounded-full p-0.5 text-sm font-semibold ring-1 ring-white/15 sm:flex">
            {(["user", "judge"] as const).map((m) => (
              <button
                key={m}
                role="radio"
                aria-checked={mode === m}
                onClick={() => setMode(m)}
                title={m === "judge" ? "Show the agents, code checks and revisions behind each plan" : "Plan an event as a regular user"}
                className={`rounded-full px-3 py-1.5 transition-colors ${mode === m ? "bg-[#f5f1ff] text-[#1a1530]" : "text-ink-2 hover:text-ink"}`}
              >
                {m === "user" ? "User" : "Judge"}
              </button>
            ))}
          </div>
          {path !== "/plan" && (
            <Link
              href="/plan"
              className="hidden whitespace-nowrap rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-4 py-2 text-sm font-bold min-[420px]:inline-block text-[#1a1530] shadow-[0_8px_24px_-10px_rgba(255,95,162,.8)] transition-transform hover:-translate-y-0.5"
            >
              Start planning
            </Link>
          )}
          <button
            className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-white/10 md:hidden"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
              <path d={open ? "M5 5l10 10M15 5L5 15" : "M3 6h14M3 10h14M3 14h14"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div id="site-menu" className="site-bar mx-auto mt-2 max-w-5xl rounded-[1.4rem] p-3 md:hidden" data-scrolled="true">
          <nav aria-label="Mobile" className="flex flex-col">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="display rounded-lg px-3 py-2.5 text-2xl text-ink">
                {n.label}
              </Link>
            ))}
            <Link href="/plan" className="display rounded-lg px-3 py-2.5 text-2xl text-[#ffd9a8]">
              Start planning
            </Link>
            <div className="mt-2 flex items-center gap-2 px-3 pb-1 text-sm">
              <span className="text-ink-2">View:</span>
              {(["user", "judge"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-full px-3 py-1 font-bold ring-1 ${mode === m ? "bg-[#f5f1ff] text-[#1a1530] ring-transparent" : "ring-white/20"}`}>
                  {m === "user" ? "User" : "Judge"}
                </button>
              ))}
            </div>
          </nav>
        </div>
      )}

    </header>
      {mode === "judge" && (
        <p className="site-bar no-print relative z-20 [--color-white:#ffffff] mx-auto mt-1 w-fit max-w-[calc(100%-1rem)] rounded-full px-4 py-1.5 text-center text-sm text-mastermind" data-scrolled="true">
          <strong>Judge view is on.</strong> Plans show the live agent transcript, code checks, issue ledger and revision history.
        </p>
      )}
    </>
  );
}
