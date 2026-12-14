import Link from "next/link";
import { MotionToggle } from "./MotionToggle";
import { LogoMark } from "./Logo";
import { Unfold } from "./Type";
import { PROFILES, PROFILE_IDS } from "@/lib/profiles";

const REPO = "https://github.com/cracking-bytes/promptwars-occasio";

const SOCIALS = [
  { label: "GitHub", href: "https://github.com/cracking-bytes", icon: "M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" },
  { label: "LinkedIn", href: "https://in.linkedin.com/in/bhavikanagdeo", icon: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" },
  { label: "Instagram @cracking.bytes", href: "https://www.instagram.com/cracking.bytes/", icon: "M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.72 3.72 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 0 1-1.38-.9 3.72 3.72 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2zm0 3.1a6.7 6.7 0 1 0 0 13.4 6.7 6.7 0 0 0 0-13.4zm0 11.05a4.35 4.35 0 1 1 0-8.7 4.35 4.35 0 0 1 0 8.7zm6.97-11.3a1.56 1.56 0 1 1-3.13 0 1.56 1.56 0 0 1 3.13 0z" },
  { label: "Portfolio", href: "https://bhavika-nagdeo.vercel.app/", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.6 15.6 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.07 16zm2.95-8H5.07a8 8 0 0 1 4.33-3.56A15.6 15.6 0 0 0 8.02 8zM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96zM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38z" },
];

/** Letter colours for the closing wordmark: the hero's three ribbon colours, walked across the word. */
const RIBBON = ["#ffd9a8", "#ffb3a8", "#ff8fbf", "#ff5fa2", "#c77ad8", "#8f84f0", "#5b8cff"];

export function Footer() {
  const head = "mb-4 text-sm font-semibold text-[#ffd9a8]";
  const link = "text-[15px] text-white/65 transition-colors hover:text-white";
  return (
    <footer className="no-print relative mt-16 [--color-white:#ffffff] overflow-hidden bg-[#09071a] text-white/80">
      {/* a thin line of the ribbon light where the page meets the footer */}
      <div aria-hidden className="h-px bg-[linear-gradient(90deg,transparent,#ffd9a8_20%,#ff5fa2_50%,#5b8cff_80%,transparent)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-64 w-[70rem] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(255,95,162,.16),transparent)]" />

      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-8 py-16 sm:flex-row sm:items-end">
          <div>
            <Unfold as="p" text="Got an occasion coming up?" className="display text-4xl font-semibold leading-[1.02] text-white sm:text-5xl" />
            <p className="mt-3 max-w-[48ch] text-white/60">From a 30-guest birthday to a 3-day wedding. Plan it in about a minute, no sign-up.</p>
          </div>
          <Link
            href="/plan"
            className="shrink-0 rounded-full bg-[linear-gradient(100deg,#ffd9a8,#ff8fbf_55%,#9db7ff)] px-7 py-3.5 text-lg font-bold text-[#1a1530] shadow-[0_14px_40px_-14px_rgba(255,95,162,.9)] transition-transform hover:-translate-y-0.5"
          >
            Start planning
          </Link>
        </div>

        <div className="grid gap-10 border-t border-white/10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 rounded-xl">
              <LogoMark size={36} />
              <span className="display text-2xl font-semibold text-white">Occasio</span>
            </Link>
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-white/60">
              Three AI planners build, challenge and fix your event plan, and code checks every number before you see it.
            </p>
          </div>

          <nav aria-label="Product">
            <h2 className={head}>Product</h2>
            <ul className="space-y-2.5">
              {[
                ["Start planning", "/plan"],
                ["Occasions", "/occasions"],
                ["How it works", "/how-it-works"],
                ["Built by", "/team"],
                ["Judge view", "/plan?view=judge"],
              ].map(([t, h]) => (
                <li key={t}>
                  <Link href={h} className={link}>
                    {t}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Plans for">
            <h2 className={head}>Plans for</h2>
            <ul className="space-y-2.5">
              {PROFILE_IDS.filter((p) => p !== "custom").map((p) => (
                <li key={p}>
                  <Link href={`/plan?occasion=${p}`} className={link}>
                    {PROFILES[p].label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Open source">
            <h2 className={head}>Open source</h2>
            <ul className="space-y-2.5">
              {[
                ["Source code", REPO],
                ["Agent prompts", `${REPO}/blob/main/PROMPTS.md`],
                ["Architecture", `${REPO}/blob/main/ARCHITECTURE.md`],
                ["Test results", `${REPO}/blob/main/TEST_CASES.md`],
              ].map(([t, h]) => (
                <li key={t}>
                  <a href={h} target="_blank" rel="noreferrer" className={link}>
                    {t}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className={head}>Made by</h2>
            <a href="https://bhavika-nagdeo.vercel.app/" target="_blank" rel="noreferrer" className="display text-lg font-semibold text-white hover:underline">
              Bhavika Nagdeo
            </a>
            <div className="mt-4 flex gap-2">
              {SOCIALS.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  title={s.label}
                  className="grid size-10 place-items-center rounded-full text-white/70 ring-1 ring-white/20 transition-colors hover:bg-white hover:text-[#1a1530]"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d={s.icon} />
                  </svg>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Occasio. Listed prices are published prices, not quotes; everything else is an AI estimate.</span>
          <span className="flex items-center gap-3">
            Your plans stay in your browser.
            <MotionToggle className="shrink-0 whitespace-nowrap text-white/80" />
          </span>
        </div>
      </div>

      {/* closing wordmark, cropped by the page edge */}
      <div aria-hidden className="pointer-events-none relative -mb-[0.24em] select-none overflow-hidden text-center">
        <Unfold as="p" text="Occasio" colors={RIBBON} className="display text-[20.5vw] font-bold leading-[0.8] tracking-[-0.03em]" />
      </div>
    </footer>
  );
}
