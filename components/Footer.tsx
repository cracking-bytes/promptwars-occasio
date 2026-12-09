import Link from "next/link";
import { LogoMark } from "./Logo";
import { PROFILES, PROFILE_IDS } from "@/lib/profiles";

const NIGHT = "#1d1a3f"; // footer night sky / silhouette ink
/** Round computed SVG coordinates so server and client render identical strings (avoids hydration mismatch). */
const r2 = (n: number) => Math.round(n * 100) / 100;

const REPO = "https://github.com/cracking-bytes/promptwars-occasio";

/** Small celebration burst in agent colours (echoes the logo). */
function Burst({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const colors = ["#3d3bbf", "#d98e04", "#b42335", "#0b7a6f"];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="twinkle">
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={r2(Math.cos(a) * 14)} cy={r2(Math.sin(a) * 14)} r={1.8} fill={colors[i % 4]} />;
      })}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        return <circle key={`i${i}`} cx={r2(Math.cos(a) * 7)} cy={r2(Math.sin(a) * 7)} r={1.4} fill={colors[(i + 1) % 4]} />;
      })}
    </g>
  );
}

function Tree({ x, base, h = 26, r = 9 }: { x: number; base: number; h?: number; r?: number }) {
  return (
    <g fill={NIGHT}>
      <rect x={x - 1.5} y={base - h} width={3} height={h} />
      <circle cx={x} cy={base - h} r={r} />
    </g>
  );
}

function Skyline() {
  const G = 200; // ground line
  return (
    <svg viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice" className="-mb-px block h-[150px] w-full sm:h-[210px]" aria-hidden>
      <defs>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2b43a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f2b43a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* fireworks */}
      <Burst x={330} y={60} s={1.1} />
      <Burst x={980} y={44} s={0.9} />
      <Burst x={1290} y={78} s={0.7} />

      {/* rising lantern (like a hot-air balloon) */}
      <g className="lantern">
        <path d="M640 40 q16 -2 18 18 q-2 20 -18 24 q-16 -4 -18 -24 q2 -20 18 -18z" fill="#b42335" />
        <path d="M640 40 q6 20 0 42 M640 40 q-6 20 0 42" stroke="#ff8a97" strokeWidth="1.2" fill="none" />
        <rect x="635" y="84" width="10" height="5" rx="1.5" fill="#f2b43a" />
      </g>

      {/* rolling ground */}
      <path d={`M0 ${G} C 160 150, 360 150, 520 176 S 820 140, 1000 168 S 1300 150, 1440 170 L1440 230 L0 230 Z`} fill={NIGHT} />

      {/* mandap (wedding canopy) */}
      <g fill={NIGHT}>
        <rect x="118" y="150" width="124" height="10" />
        <rect x="126" y="104" width="7" height="48" />
        <rect x="227" y="104" width="7" height="48" />
        <rect x="160" y="112" width="5" height="40" />
        <rect x="195" y="112" width="5" height="40" />
        <path d="M112 106 Q180 40 248 106 Z" />
        <rect x="177" y="50" width="6" height="16" />
        <circle cx="180" cy="48" r="5" />
      </g>
      <path d="M128 112 q26 14 52 0 q26 14 52 0" stroke="#f2b43a" strokeWidth="2.5" fill="none" />

      <Tree x={60} base={186} h={30} r={11} />
      <Tree x={88} base={182} h={22} r={8} />
      <Tree x={278} base={168} h={28} r={10} />

      {/* marquee tent with flags */}
      <g fill={NIGHT}>
        <path d="M380 170 L420 112 L460 170 Z" />
        <path d="M430 170 L480 98 L530 170 Z" />
        <path d="M500 172 L540 116 L580 172 Z" />
        <rect x="378" y="166" width="204" height="12" />
        <rect x="479" y="78" width="2" height="22" />
      </g>
      <path d="M481 78 l14 5 l-14 5z" fill="#ff6b7d" />
      <path d="M419 96 v18 M539 100 v18" stroke={NIGHT} strokeWidth="2" />
      <path d="M420 96 l10 4 l-10 4z" fill="#3fcfbf" />
      <path d="M540 100 l10 4 l-10 4z" fill="#f2b43a" />

      {/* concert stage with light beams */}
      <polygon points="742,96 712,176 770,176" fill="url(#beam)" />
      <polygon points="842,96 818,176 880,176" fill="url(#beam)" />
      <g fill={NIGHT}>
        <rect x="700" y="90" width="190" height="8" />
        <rect x="704" y="90" width="7" height="80" />
        <rect x="879" y="90" width="7" height="80" />
        <rect x="694" y="160" width="202" height="20" />
        <rect x="722" y="128" width="16" height="32" rx="2" />
        <rect x="852" y="128" width="16" height="32" rx="2" />
        <circle cx="742" cy="100" r="5" />
        <circle cx="842" cy="100" r="5" />
      </g>
      <circle cx="742" cy="102" r="2.2" fill="#f2b43a" />
      <circle cx="842" cy="102" r="2.2" fill="#f2b43a" />

      <Tree x={930} base={168} h={34} r={12} />

      {/* string lights between poles */}
      <g fill={NIGHT}>
        <rect x="960" y="110" width="4" height="60" />
        <rect x="1110" y="104" width="4" height="66" />
      </g>
      <path d="M962 112 Q1036 150 1112 106" stroke={NIGHT} strokeWidth="2" fill="none" />
      {Array.from({ length: 9 }).map((_, i) => {
        const t = (i + 1) / 10;
        const x = (1 - t) * (1 - t) * 962 + 2 * (1 - t) * t * 1036 + t * t * 1112;
        const y = (1 - t) * (1 - t) * 112 + 2 * (1 - t) * t * 150 + t * t * 106;
        return <circle key={i} cx={r2(x)} cy={r2(y + 4)} r="3.2" fill="#f2b43a" className="twinkle" style={{ animationDelay: `${i * 0.25}s` }} />;
      })}

      {/* balloon cluster */}
      {[
        { x: 1180, y: 96, c: "#3d3bbf" },
        { x: 1200, y: 82, c: "#b42335" },
        { x: 1218, y: 100, c: "#d98e04" },
        { x: 1196, y: 112, c: "#0b7a6f" },
      ].map((b, i) => (
        <g key={i}>
          <path d={`M${b.x} ${b.y + 13} Q${b.x + 6} ${b.y + 40} 1198 160`} stroke={NIGHT} strokeWidth="1.5" fill="none" />
          <ellipse cx={b.x} cy={b.y} rx="10" ry="13" fill={b.c} />
        </g>
      ))}

      {/* tiered cake with a candle */}
      <g fill={NIGHT}>
        <rect x="1290" y="150" width="70" height="22" rx="3" />
        <rect x="1300" y="132" width="50" height="20" rx="3" />
        <rect x="1310" y="116" width="30" height="18" rx="3" />
        <rect x="1323" y="104" width="4" height="13" />
      </g>
      <path d="M1325 92 q5 6 0 12 q-5 -6 0 -12z" fill="#f2b43a" className="twinkle" />

      <Tree x={1400} base={170} h={30} r={11} />
    </svg>
  );
}

export function Footer() {
  const col = "display mb-4 text-sm font-bold text-white";
  const link = "text-[15px] text-white/65 transition-colors hover:text-white";
  return (
    <footer className="no-print mt-20 text-white/85">
      <Skyline />
      <div style={{ background: NIGHT }}>
        <div className="mx-auto max-w-7xl px-6">
          {/* CTA band */}
          <div className="flex flex-col items-start justify-between gap-5 border-b border-white/10 py-10 sm:flex-row sm:items-center">
            <div>
              <p className="display text-3xl font-extrabold text-white sm:text-4xl">Got an occasion coming up?</p>
              <p className="mt-1 text-white/65">From a 30-guest birthday to a 3-day wedding. Plan it in about a minute.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/plan" className="rounded-full bg-white px-6 py-3 font-bold text-ink transition-colors hover:bg-workhorse-soft">
                Start planning
              </Link>
              <Link href="/plan?example=wedding" className="rounded-full px-5 py-3 font-bold text-white ring-1 ring-white/25 transition-colors hover:bg-white/10">
                Try the wedding example
              </Link>
            </div>
          </div>

          {/* columns */}
          <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-white">
                  <LogoMark size={32} animate={false} />
                </span>
                <span>
                  <span className="display block text-2xl font-extrabold leading-none text-white">Occasio</span>
                  <span className="mt-1 block text-sm text-white/55">Every occasion. Every detail.</span>
                </span>
              </div>
              <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-white/65">
                Three AI planners build, challenge and fix your event plan, and code checks every number before you see it.
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                {["Powered by Gemini", "Runs on Google Cloud", "No sign-up"].map((b) => (
                  <span key={b} className="rounded-full px-3 py-1 text-white/70 ring-1 ring-white/15">
                    {b}
                  </span>
                ))}
              </div>
            </div>

            <nav aria-label="Product">
              <h2 className={col}>Product</h2>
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
              <h2 className={col}>Plans for</h2>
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
              <h2 className={col}>Open source</h2>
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
          </div>

          <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-sm text-white/45 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 Occasio</span>
            <span>Costs are planning estimates, not quotes. Plans stay in your browser.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
