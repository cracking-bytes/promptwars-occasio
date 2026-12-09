"use client";

import { useState } from "react";

/**
 * Occasio mark: a calendar page with a celebration burst.
 * Burst particles use the agent colours (Mastermind indigo, Workhorse marigold, Devil's Advocate crimson)
 * plus code-check teal: the logo encodes "three agents + code".
 * Motion: calendar pops in → rings drop → burst fires outward. Replays on hover. Transform/opacity only.
 */
const BURST: { x: number; y: number; r: number; c: string; d: number }[] = (() => {
  const colors = ["#3d3bbf", "#d98e04", "#b42335", "#0b7a6f"];
  const out: { x: number; y: number; r: number; c: string; d: number }[] = [];
  const cx = 22;
  const cy = 54;
  // four arcs of particles spraying from the lower-left toward the upper-right
  const rings = [
    { n: 5, rad: 9, r: 2.2 },
    { n: 6, rad: 16, r: 2 },
    { n: 7, rad: 23, r: 1.8 },
    { n: 8, rad: 30, r: 1.5 },
  ];
  rings.forEach((ring, ri) => {
    for (let i = 0; i < ring.n; i++) {
      const a = (-92 + (84 / (ring.n - 1)) * i) * (Math.PI / 180);
      out.push({ x: Math.round((cx + Math.cos(a) * ring.rad) * 100) / 100, y: Math.round((cy + Math.sin(a) * ring.rad) * 100) / 100, r: ring.r, c: colors[(i + ri) % 4], d: 0.5 + ri * 0.1 + i * 0.02 });
    }
  });
  return out;
})();

export function LogoMark({ size = 40, animate = true, className = "" }: { size?: number; animate?: boolean; className?: string }) {
  const [k, setK] = useState(0);
  return (
    <svg
      key={k}
      viewBox="0 0 72 72"
      width={size}
      height={size}
      className={`${animate ? "logo-anim" : ""} ${className}`}
      onMouseEnter={animate ? () => setK((x) => x + 1) : undefined}
      role="img"
      aria-label="Occasio logo"
    >
      {/* calendar body */}
      <g className="logo-cal">
        <rect x="6" y="12" width="52" height="52" rx="9" fill="#ffffff" stroke="#1a1c29" strokeWidth="4" />
        <path d="M6 21a9 9 0 0 1 9-9h34a9 9 0 0 1 9 9v5H6z" fill="#1a1c29" />
        {/* page curl, bottom right */}
        <path d="M58 48 L44 64 L44 54 a6 6 0 0 1 6 -6z" fill="#1a1c29" />
      </g>
      <g className="logo-rings">
        <rect x="17" y="5" width="5" height="13" rx="2.5" fill="#1a1c29" stroke="#ffffff" strokeWidth="1.5" />
        <rect x="42" y="5" width="5" height="13" rx="2.5" fill="#1a1c29" stroke="#ffffff" strokeWidth="1.5" />
      </g>
      {/* burst */}
      <g>
        <circle className="logo-core" cx="22" cy="54" r="3.2" fill="#d98e04" />
        {BURST.map((p, i) => (
          <circle
            key={i}
            className="logo-p"
            cx={p.x}
            cy={p.y}
            r={p.r}
            fill={p.c}
            style={{ animationDelay: `${p.d}s`, transformOrigin: "22px 54px" }}
          />
        ))}
      </g>
    </svg>
  );
}

export function Logo({ size = 36, animate = true, tagline = false }: { size?: number; animate?: boolean; tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} animate={animate} />
      <span className="leading-none">
        <span className="display block text-[1.35em] font-extrabold tracking-tight text-ink">Occasio</span>
        {tagline && <span className="mt-0.5 block text-[0.7em] text-ink-3">Every occasion. Every detail.</span>}
      </span>
    </span>
  );
}
