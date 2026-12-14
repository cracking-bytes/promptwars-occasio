import Link from "next/link";
import { MotionToggle } from "./MotionToggle";
import { PROFILES, PROFILE_IDS } from "@/lib/profiles";

/** Footer artwork: "image" = painted campfire photo-art, "painting" = generated SVG landscape. Flip to revert. */
const FOOTER_ART: "image" | "painting" = "image";

const REPO = "https://github.com/cracking-bytes/promptwars-occasio";
const BASE = "#0c0a1f"; // darkest foreground = footer base

const SOCIALS = [
  { label: "GitHub", href: "https://github.com/cracking-bytes", icon: "M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" },
  { label: "LinkedIn", href: "https://in.linkedin.com/in/bhavikanagdeo", icon: "M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" },
  { label: "Instagram @cracking.bytes", href: "https://www.instagram.com/cracking.bytes/", icon: "M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.23.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.06.41 2.23.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.23a3.72 3.72 0 0 1-.9 1.38c-.42.42-.82.68-1.38.9-.42.16-1.06.36-2.23.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.23-.41a3.72 3.72 0 0 1-1.38-.9 3.72 3.72 0 0 1-.9-1.38c-.16-.42-.36-1.06-.41-2.23C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.23.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.06-.36 2.23-.41C8.42 2.21 8.8 2.2 12 2.2zm0 3.1a6.7 6.7 0 1 0 0 13.4 6.7 6.7 0 0 0 0-13.4zm0 11.05a4.35 4.35 0 1 1 0-8.7 4.35 4.35 0 0 1 0 8.7zm6.97-11.3a1.56 1.56 0 1 1-3.13 0 1.56 1.56 0 0 1 3.13 0z" },
  { label: "Portfolio", href: "https://bhavika-nagdeo.vercel.app/", icon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.93 6h-2.95a15.6 15.6 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14a8.2 8.2 0 0 1 0-4h3.38a16.5 16.5 0 0 0 0 4H4.26zm.81 2h2.95c.32 1.25.78 2.45 1.38 3.56A8 8 0 0 1 5.07 16zm2.95-8H5.07a8 8 0 0 1 4.33-3.56A15.6 15.6 0 0 0 8.02 8zM12 19.96A14.1 14.1 0 0 1 10.09 16h3.82A14.1 14.1 0 0 1 12 19.96zM14.34 14H9.66a14.7 14.7 0 0 1 0-4h4.68a14.7 14.7 0 0 1 0 4zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14a16.5 16.5 0 0 0 0-4h3.38a8.2 8.2 0 0 1 0 4h-3.38z" },
];

/* ---------- deterministic scene geometry (identical on server and client) ---------- */
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A ridge line: sum of sines → closed path down to the bottom. */
function ridge(base: number, amp: number, f: [number, number, number], phase: number, bottom = 520) {
  const pts: string[] = [];
  for (let x = 0; x <= 1440; x += 24) {
    const y = base - amp * (0.55 * Math.sin(x * f[0] + phase) + 0.3 * Math.sin(x * f[1] + phase * 2.1) + 0.15 * Math.sin(x * f[2] + phase * 0.7));
    pts.push(`${x},${r1(y)}`);
  }
  return `M0,${bottom} L${pts.join(" L")} L1440,${bottom} Z`;
}

const STARS = Array.from({ length: 26 }, (_, i) => ({
  x: r1(((Math.sin(i * 7.1) + 1) / 2) * 1440),
  y: r1(((Math.sin(i * 3.7 + 1) + 1) / 2) * 110 + 14),
  r: i % 6 === 0 ? 1.4 : 0.9,
  d: r1((i % 7) * 0.45),
}));

/** Soft bokeh lights for the festival valley (deterministic). */
const BOKEH = Array.from({ length: 34 }, (_, i) => {
  const rnd = (k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);
  return {
    x: r1(380 + rnd(1) * 760),
    y: r1(352 + rnd(2) * 46),
    r: r1(3 + rnd(3) * 9),
    c: ["#ffb400", "#ffd27a", "#ff9a7a", "#7fb1ff"][i % 4],
    o: r1(0.35 + rnd(4) * 0.5),
  };
});

/** Static painted landscape. No animation inside: filters render once. */
function Painting() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 h-[520px] w-full" aria-hidden>
      <defs>
        <linearGradient id="psky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0d24" stopOpacity="0" />
          <stop offset="0.28" stopColor="#151240" />
          <stop offset="0.5" stopColor="#1b2a6b" />
          <stop offset="0.62" stopColor="#5a3a7a" />
          <stop offset="0.7" stopColor="#c9785e" />
          <stop offset="0.76" stopColor="#ffb85c" />
        </linearGradient>
        <radialGradient id="pglow" cx="0.55" cy="0.72" r="0.5">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#ff8a6a" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ff8a6a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pmoon">
          <stop offset="0" stopColor="#fff3dc" stopOpacity="0.7" />
          <stop offset="0.35" stopColor="#ffe2b0" stopOpacity="0.18" />
          <stop offset="1" stopColor="#ffe2b0" stopOpacity="0" />
        </radialGradient>
        {[
          ["p1", "#6d6fb8", "#3b3f86"],
          ["p2", "#47478f", "#272a63"],
          ["p3", "#2c2a66", "#1a1846"],
          ["p4", "#1c1a4a", "#110f30"],
          ["p5", "#120f30", "#0c0a1f"],
        ].map(([id, top, bot]) => (
          <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={top} />
            <stop offset="1" stopColor={bot} />
          </linearGradient>
        ))}
        {/* brushed edges: turbulence-driven displacement */}
        <filter id="brush" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="18" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="brushHaze" x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.01 0.025" numOctaves="3" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation="2.2" />
        </filter>
        <filter id="mist" x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="bokeh" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>

      {/* sky + afterglow + moon */}
      <rect width="1440" height="520" fill="url(#psky)" />
      <rect width="1440" height="520" fill="url(#pglow)" />
      <circle cx="1130" cy="150" r="120" fill="url(#pmoon)" />
      <circle cx="1130" cy="150" r="20" fill="#fff4e2" opacity="0.95" />

      {/* painted ridges, far → near */}
      <path d={ridge(300, 58, [0.0035, 0.009, 0.021], 0.6)} fill="url(#p1)" filter="url(#brushHaze)" opacity="0.9" />
      <ellipse cx="560" cy="318" rx="520" ry="16" fill="#e8d6ff" opacity="0.18" filter="url(#mist)" />
      <path d={ridge(335, 46, [0.0045, 0.012, 0.027], 2.2)} fill="url(#p2)" filter="url(#brushHaze)" />
      <ellipse cx="980" cy="350" rx="560" ry="14" fill="#ffd8b0" opacity="0.16" filter="url(#mist)" />

      {/* festival valley: soft bokeh lights */}
      <g filter="url(#bokeh)">
        {BOKEH.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={b.c} opacity={b.o} />
        ))}
      </g>

      <path d={ridge(372, 36, [0.0055, 0.015, 0.033], 4.1)} fill="url(#p3)" filter="url(#brush)" />
      <ellipse cx="420" cy="392" rx="480" ry="12" fill="#c9b8ff" opacity="0.12" filter="url(#mist)" />
      <path d={ridge(405, 26, [0.0065, 0.018, 0.039], 1.3)} fill="url(#p4)" filter="url(#brush)" />
      <path d={ridge(440, 18, [0.0075, 0.021, 0.043], 5.7)} fill="url(#p5)" filter="url(#brush)" />
      <rect y="455" width="1440" height="65" fill={BASE} />
    </svg>
  );
}

/** Animated layer kept separate from the filtered painting (cheap: transform/opacity on small divs). */
function Lights() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
      {[
        { l: "22%", t: "150px", s: 34, d: "0s" },
        { l: "68%", t: "110px", s: 26, d: "2s" },
        { l: "40%", t: "80px", s: 20, d: "4s" },
        { l: "84%", t: "200px", s: 22, d: "1s" },
      ].map((p, i) => (
        <span
          key={i}
          className="lantern absolute rounded-full"
          style={{
            left: p.l,
            top: p.t,
            width: p.s,
            height: p.s,
            animationDelay: p.d,
            background: "radial-gradient(circle, rgba(255,214,140,.95) 0 18%, rgba(255,160,90,.45) 35%, rgba(255,140,90,0) 70%)",
          }}
        />
      ))}
      {STARS.map((s, i) => (
        <span key={i} className="twinkle absolute rounded-full bg-white" style={{ left: `${(s.x / 1440) * 100}%`, top: s.y, width: s.r * 2, height: s.r * 2, animationDelay: `${s.d}s` }} />
      ))}
    </div>
  );
}

const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23g)' opacity='.5'/></svg>\")";

export function Footer() {
  const head = "display mb-4 text-[15px] font-bold text-white";
  const link = "text-[15px] text-white/60 transition-colors hover:text-white";
  return (
    <footer className="no-print relative mt-10 overflow-hidden text-white/80" style={{ background: FOOTER_ART === "image" ? BASE : `linear-gradient(to bottom, transparent 0, transparent 480px, ${BASE} 480px)` }}>
      {FOOTER_ART === "image" ? (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/footer-campfire.webp" alt="" width={2048} height={711} loading="lazy" className="absolute inset-0 size-full object-cover object-[50%_62%]" />
          {/* blend into the page above and the footer base below */}
          <div className="absolute inset-0" style={{ background: `linear-gradient(to bottom, #0f0d24 0%, rgba(15,13,36,.35) 14%, rgba(12,10,31,.25) 30%, rgba(12,10,31,.6) 55%, rgba(12,10,31,.82) 100%)` }} />
        </div>
      ) : (
        <>
          <Painting />
          <Lights />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-[0.08] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
        </>
      )}
      <div className={`relative mx-auto max-w-7xl px-6 ${FOOTER_ART === "image" ? "pt-[220px] sm:pt-[280px]" : "pt-[360px] sm:pt-[420px]"}`}>
        <div className="flex flex-col items-start justify-between gap-5 pb-10 sm:flex-row sm:items-end">
          <div>
            <p className="display text-3xl font-extrabold text-white sm:text-4xl">Got an occasion coming up?</p>
            <p className="mt-1 text-white/60">From a 30-guest birthday to a 3-day wedding. Plan it in about a minute.</p>
          </div>
          <Link href="/plan" className="rounded-full bg-white px-6 py-3 font-bold text-[#1a1c29] transition-transform hover:-translate-y-0.5">
            Start planning
          </Link>
        </div>

        <div className="grid gap-10 border-t border-white/10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
          <div>
            <p className="display text-2xl font-extrabold text-white">Occasio</p>
            <p className="mt-1 text-sm text-white/50">Every occasion. Every detail.</p>
            <p className="mt-4 max-w-xs text-[15px] leading-relaxed text-white/60">Three AI planners build, challenge and fix your event plan, and code checks every number before you see it.</p>
          </div>

          <nav aria-label="Product">
            <h2 className={head}>Product</h2>
            <ul className="space-y-2.5">
              {[
                ["Start planning", "/plan"],
                ["Dashboard", "/dashboard"],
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
            <a href="https://bhavika-nagdeo.vercel.app/" target="_blank" rel="noreferrer" className="text-[15px] font-bold text-white hover:underline">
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
                  className="grid size-10 place-items-center rounded-full text-white/70 ring-1 ring-white/20 transition-colors hover:bg-white hover:text-[#1a1c29]"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d={s.icon} />
                  </svg>
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Occasio. Costs are planning estimates, not quotes.</span>
          <span className="flex items-center gap-3">
            Your plans stay in your browser.
            <MotionToggle className="text-white/80" />
          </span>
        </div>
      </div>
    </footer>
  );
}
