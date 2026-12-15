/**
 * A painted festive night, drawn in code (no image assets): dusk sky, a full moon, a palace with chhatri domes,
 * layered hills, a marigold garland of lights and a few rising sky lanterns.
 * Static SVG with radial-gradient glows (no blur filters); the only motion is opacity/transform on a handful of
 * small elements, switched off by prefers-reduced-motion / the in-app Motion switch.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;
const rnd = (i: number, k: number) => Math.abs((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1);

/** A ridge: a sum of sines closed down to the bottom of the scene. */
function ridge(base: number, amp: number, f: [number, number], phase: number, bottom = 600) {
  const pts: string[] = [];
  for (let x = 0; x <= 1600; x += 20) {
    const y = base - amp * (0.65 * Math.sin(x * f[0] + phase) + 0.35 * Math.sin(x * f[1] + phase * 1.7));
    pts.push(`${x},${r1(y)}`);
  }
  return `M0,${bottom} L${pts.join(" L")} L1600,${bottom} Z`;
}

const STARS = Array.from({ length: 46 }, (_, i) => ({ x: r1(rnd(i, 1) * 1600), y: r1(rnd(i, 2) * 230 + 8), r: rnd(i, 3) > 0.85 ? 1.6 : 0.9, d: r1(rnd(i, 4) * 3) }));

/** A garland strung across the sky: points on a catenary-ish curve, with bulbs. */
function garland(y0: number, sag: number, n: number) {
  const pts = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1);
    return { x: r1(-20 + u * 1640), y: r1(y0 + sag * 4 * u * (1 - u)) };
  });
  const d = `M${pts.map((p) => `${p.x},${p.y}`).join(" L")}`;
  return { d, pts };
}
const G1 = garland(26, 120, 34);
const G2 = garland(8, 70, 26);
const BULB = ["#ffd9a8", "#ff8fbf", "#ffc23d", "#9db7ff"];

const LANTERNS = [
  { x: 210, y: 250, s: 1, d: "0s" },
  { x: 380, y: 180, s: 0.7, d: "3s" },
  { x: 1180, y: 300, s: 0.85, d: "1.5s" },
  { x: 1400, y: 210, s: 0.6, d: "4.5s" },
  { x: 640, y: 120, s: 0.5, d: "6s" },
];

/** A chhatri: four slim pillars under a bulb dome with a finial. */
function Chhatri({ x, y, w }: { x: number; y: number; w: number }) {
  const h = w * 0.9;
  return (
    <g>
      <rect x={x} y={y - h} width={w} height={h} fill="#1b1233" />
      <rect x={x - w * 0.08} y={y - h - w * 0.08} width={w * 1.16} height={w * 0.1} fill="#1b1233" />
      <path d={`M${x},${y - h - w * 0.08} C${x},${y - h - w * 0.75} ${x + w},${y - h - w * 0.75} ${x + w},${y - h - w * 0.08} Z`} fill="#1b1233" />
      <rect x={x + w / 2 - 1} y={y - h - w * 0.95} width={2} height={w * 0.3} fill="#1b1233" />
      {[0.22, 0.5, 0.78].map((u) => (
        <rect key={u} x={x + w * u - w * 0.07} y={y - h * 0.8} width={w * 0.14} height={h * 0.62} rx={w * 0.07} fill="#ffcf8a" opacity="0.55" />
      ))}
    </g>
  );
}

export function FestiveScene({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none overflow-hidden ${className}`}>
      <svg viewBox="0 0 1600 600" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id="fs-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d0b1e" />
            <stop offset="0.35" stopColor="#1d1240" />
            <stop offset="0.58" stopColor="#4a1d55" />
            <stop offset="0.72" stopColor="#a8426a" />
            <stop offset="0.82" stopColor="#ff9a7a" />
            <stop offset="0.9" stopColor="#ffd9a8" />
          </linearGradient>
          <radialGradient id="fs-moon-glow">
            <stop offset="0" stopColor="#ffe9c7" stopOpacity="0.75" />
            <stop offset="0.3" stopColor="#ffd9a8" stopOpacity="0.22" />
            <stop offset="1" stopColor="#ffd9a8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fs-moon" cx="0.42" cy="0.4">
            <stop offset="0" stopColor="#fff6e6" />
            <stop offset="0.7" stopColor="#ffe2b8" />
            <stop offset="1" stopColor="#f3c58f" />
          </radialGradient>
          <radialGradient id="fs-bulb">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#ffd9a8" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ffd9a8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="fs-lantern">
            <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#ff9a5a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ff9a5a" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="fs-h1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b3a78" />
            <stop offset="1" stopColor="#3a1f55" />
          </linearGradient>
          <linearGradient id="fs-h2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2160" />
            <stop offset="1" stopColor="#211640" />
          </linearGradient>
          <linearGradient id="fs-h3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f1640" />
            <stop offset="1" stopColor="#0d0b1e" />
          </linearGradient>
        </defs>

        <rect width="1600" height="600" fill="url(#fs-sky)" />
        {STARS.map((s, i) => (
          <circle key={i} className={i % 3 === 0 ? "twinkle" : undefined} style={i % 3 === 0 ? { animationDelay: `${s.d}s` } : undefined} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.8" />
        ))}

        {/* moon */}
        <circle cx="1220" cy="190" r="230" fill="url(#fs-moon-glow)" />
        <circle cx="1220" cy="190" r="92" fill="url(#fs-moon)" />
        <circle cx="1190" cy="170" r="14" fill="#f0c896" opacity="0.35" />
        <circle cx="1252" cy="214" r="9" fill="#f0c896" opacity="0.3" />

        {/* far hills */}
        <path d={ridge(430, 40, [0.004, 0.011], 0.8)} fill="url(#fs-h1)" opacity="0.9" />

        {/* palace on the ridge: a central dome flanked by chhatris and two minarets */}
        <g transform="translate(560 0)">
          <rect x="120" y="330" width="260" height="110" fill="#1b1233" />
          <path d="M180,332 C180,250 320,250 320,332 Z" fill="#1b1233" />
          <rect x="248" y="226" width="4" height="34" fill="#1b1233" />
          <circle cx="250" cy="224" r="5" fill="#1b1233" />
          {[150, 190, 230, 270, 310, 350].map((x) => (
            <rect key={x} x={x - 7} y="372" width="14" height="34" rx="7" fill="#ffcf8a" opacity="0.6" />
          ))}
          <rect x="96" y="300" width="14" height="140" fill="#1b1233" />
          <path d="M92,302 C92,280 114,280 114,302 Z" fill="#1b1233" />
          <rect x="390" y="300" width="14" height="140" fill="#1b1233" />
          <path d="M386,302 C386,280 408,280 408,302 Z" fill="#1b1233" />
          <Chhatri x={40} y={440} w={44} />
          <Chhatri x={420} y={440} w={44} />
        </g>

        <path d={ridge(470, 34, [0.006, 0.014], 2.4)} fill="url(#fs-h2)" />
        {/* village lights in the valley */}
        {Array.from({ length: 28 }, (_, i) => (
          <circle key={i} cx={r1(80 + rnd(i, 7) * 1440)} cy={r1(488 + rnd(i, 8) * 30)} r={r1(1.4 + rnd(i, 9) * 1.8)} fill={BULB[i % 4]} opacity={r1(0.5 + rnd(i, 10) * 0.5)} />
        ))}
        <path d={ridge(520, 26, [0.008, 0.019], 4.2)} fill="url(#fs-h3)" />

        {/* garlands of lights */}
        {[G2, G1].map((g, gi) => (
          <g key={gi} opacity={gi === 0 ? 0.6 : 1}>
            <path d={g.d} fill="none" stroke="#2a1f45" strokeWidth="1.5" />
            {g.pts.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y + 6} r={gi === 0 ? 9 : 13} fill="url(#fs-bulb)" className={i % 4 === 0 ? "twinkle" : undefined} style={i % 4 === 0 ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined} />
                <circle cx={p.x} cy={p.y + 6} r={gi === 0 ? 2 : 3} fill={BULB[(i + gi) % 4]} />
              </g>
            ))}
          </g>
        ))}
      </svg>

      {/* sky lanterns: small HTML elements so the rise is a cheap transform */}
      {LANTERNS.map((l, i) => (
        <span key={i} className="lantern absolute" style={{ left: `${(l.x / 1600) * 100}%`, top: `${(l.y / 600) * 100}%`, animationDelay: l.d }}>
          <span className="block rounded-full" style={{ width: 70 * l.s, height: 70 * l.s, margin: -35 * l.s, background: "radial-gradient(circle, rgba(255,226,168,.55), rgba(255,154,90,.15) 45%, transparent 70%)" }} />
          <span className="absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 rounded-[40%_40%_30%_30%]" style={{ width: 12 * l.s, height: 16 * l.s, background: "linear-gradient(#ffe2a8, #ff9a5a)" }} />
        </span>
      ))}

      {/* melt into the page */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-[linear-gradient(to_bottom,transparent,#0f0d24)]" />
    </div>
  );
}
