import Link from "next/link";
import { PROFILES, PROFILE_IDS } from "@/lib/profiles";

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

/** Pine silhouettes along a line. */
function trees(y0: number, count: number, seed: number, minH: number, maxH: number) {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const rnd = Math.abs((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1);
    const x = r1((i / count) * 1440 + rnd * 40);
    const h = r1(minH + rnd * (maxH - minH));
    const w = r1(h * 0.28);
    const y = r1(y0 + Math.sin(i * 0.9 + seed) * 10);
    out.push(`M${x},${y} L${r1(x + w / 2)},${r1(y - h)} L${r1(x + w)},${y} Z`);
  }
  return out.join(" ");
}

const STARS = Array.from({ length: 22 }, (_, i) => ({
  x: r1(((Math.sin(i * 7.1) + 1) / 2) * 1440),
  y: r1(((Math.sin(i * 3.7 + 1) + 1) / 2) * 150 + 10),
  r: i % 5 === 0 ? 1.6 : 1,
  d: r1((i % 7) * 0.4),
}));

const LIGHTS = Array.from({ length: 9 }, (_, i) => {
  const t = (i + 1) / 10;
  return {
    x: r1((1 - t) * (1 - t) * 290 + 2 * (1 - t) * t * 420 + t * t * 560),
    y: r1((1 - t) * (1 - t) * 330 + 2 * (1 - t) * t * 370 + t * t * 326 + 5),
    c: ["#f5bd4a", "#ff7a8a", "#9d9bff", "#4fd6c6"][i % 4],
  };
});

function Scene() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 h-[520px] w-full" aria-hidden>
      <defs>
        <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f0d24" stopOpacity="0" />
          <stop offset="0.55" stopColor="#1b1745" />
          <stop offset="1" stopColor={BASE} />
        </linearGradient>
        <radialGradient id="fmoon">
          <stop offset="0" stopColor="#ffe8c2" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe8c2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="fglow">
          <stop offset="0" stopColor="#f5bd4a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#f5bd4a" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1440" height="520" fill="url(#fsky)" />

      {/* stars + moon */}
      {STARS.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className="twinkle" style={{ animationDelay: `${s.d}s` }} />
      ))}
      <circle cx="1180" cy="92" r="70" fill="url(#fmoon)" />
      <circle cx="1180" cy="92" r="22" fill="#ffeccd" />

      {/* far ridges: hazy, lighter (atmospheric depth) */}
      <path d={ridge(240, 52, [0.004, 0.011, 0.023], 0.6)} fill="#3b3585" />
      <path d={ridge(285, 40, [0.005, 0.013, 0.029], 2.2)} fill="#2d2870" />

      {/* hilltop haveli palace with lit windows: the venue */}
      <g transform="translate(730 300) scale(1.45) translate(-730 -300)">
      <g fill="#231e5c">
        <path d="M600,300 L600,232 L620,232 L620,214 Q640,186 660,214 L660,232 L700,232 L700,206 Q730,166 760,206 L760,232 L800,232 L800,214 Q820,186 840,214 L840,232 L860,232 L860,300 Z" />
        <rect x="606" y="198" width="8" height="16" />
        <path d="M600,198 Q610,186 620,198 Z" />
        <rect x="846" y="198" width="8" height="16" />
        <path d="M840,198 Q850,186 860,198 Z" />
        <rect x="727" y="150" width="6" height="18" />
        <circle cx="730" cy="148" r="4" />
      </g>
      <g fill="#f5bd4a">
        {[618, 640, 662, 684, 776, 798, 820, 842].map((x, i) => (
          <rect key={x} x={x} y="252" width="6" height="10" rx="3" opacity="0.85" className="twinkle" style={{ animationDelay: `${(i % 4) * 0.5}s` }} />
        ))}
        <path d="M716,262 v-14 a14,14 0 0 1 28,0 v14 z" opacity="0.7" />
      </g>
      </g>

      {/* mid hills + tree line */}
      <path d={ridge(330, 30, [0.006, 0.017, 0.031], 4.1)} fill="#1c1849" />
      <path d={trees(338, 46, 3, 26, 52)} fill="#1c1849" />

      {/* rising lanterns */}
      {[
        { x: 300, y: 210, d: "0s" },
        { x: 1020, y: 170, d: "2s" },
        { x: 470, y: 150, d: "4s" },
      ].map((l, i) => (
        <g key={i} className="lantern" style={{ animationDelay: l.d }}>
          <circle cx={l.x} cy={l.y + 8} r="22" fill="url(#fglow)" />
          <path d={`M${l.x - 6},${l.y} h12 l2,14 h-16 z`} fill="#ff7a8a" />
          <rect x={l.x - 3} y={l.y + 14} width="6" height="3" fill="#f5bd4a" />
        </g>
      ))}

      {/* near hills */}
      <path d={ridge(380, 22, [0.007, 0.019, 0.037], 1.3)} fill="#120f2e" />

      {/* mandap with marigold garland + string lights */}
      <g fill="#120f2e">
        <rect x="150" y="300" width="6" height="70" />
        <rect x="264" y="300" width="6" height="70" />
        <path d="M140,304 Q210,248 280,304 Z" />
        <rect x="207" y="250" width="6" height="12" />
      </g>
      <path d="M154,312 q28,16 56,0 q28,16 56,0" stroke="#f5bd4a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M290,330 Q420,370 560,326" stroke="#120f2e" strokeWidth="2" fill="none" />
      {LIGHTS.map((l, i) => (
        <circle key={i} cx={l.x} cy={l.y} r="3" fill={l.c} className="twinkle" style={{ animationDelay: `${r1(i * 0.3)}s` }} />
      ))}
      <path d={trees(400, 30, 9, 40, 78)} fill="#100d29" />

      {/* foreground: darkest, becomes the footer base */}
      <path d={ridge(430, 16, [0.008, 0.021, 0.041], 5.7)} fill={BASE} />
    </svg>
  );
}

export function Footer() {
  const head = "display mb-4 text-[15px] font-bold text-white";
  const link = "text-[15px] text-white/60 transition-colors hover:text-white";
  return (
    <footer className="no-print relative mt-10 overflow-hidden text-white/80" style={{ background: `linear-gradient(to bottom, transparent 0, transparent 420px, ${BASE} 420px)` }}>
      <Scene />
      <div className="relative mx-auto max-w-7xl px-6 pt-[340px] sm:pt-[380px]">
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
                ["Occasions", "/occasions"],
                ["How it works", "/how-it-works"],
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

        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-sm text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 Occasio. Costs are planning estimates, not quotes.</span>
          <span>Your plans stay in your browser.</span>
        </div>
      </div>
    </footer>
  );
}
