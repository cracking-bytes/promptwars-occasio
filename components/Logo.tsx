"use client";

import { useEffect, useRef } from "react";

/**
 * Occasio brand assets (from the official logo kit in /public/brand).
 * - LogoMark: static icon (calendar + celebration burst)
 * - Logo: icon + wordmark text
 * - LogoAnimated: the official motion logo (transparent WebM), with the static icon as fallback
 */
export function LogoMark({ size = 40, className = "" }: { size?: number; animate?: boolean; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/occasio-icon.svg" width={size} height={size} alt="" aria-hidden className={`shrink-0 ${className}`} style={{ width: size, height: size }} />;
}

export function Logo({ size = 36, tagline = false }: { size?: number; animate?: boolean; tagline?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="leading-none">
        <span className="display block text-[1.35em] font-extrabold tracking-tight text-ink">Occasio</span>
        {tagline && <span className="mt-0.5 block text-[0.7em] text-ink-3">Every occasion. Every detail.</span>}
      </span>
    </span>
  );
}

/** Official animated logo (square, transparent WebM) shown in full; plays once each time it scrolls into view. */
export function LogoAnimated({ width = 280, className = "" }: { width?: number; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      v.currentTime = v.duration || 4.4;
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        v.currentTime = 0;
        v.play().catch(() => {});
      }
    }, { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <video
      ref={ref}
      aria-hidden
      className={className}
      style={{ width, height: width * 0.5, objectFit: "cover" }}
      src="/brand/occasio-logo-anim-square.webm"
      muted
      playsInline
      preload="metadata"
    />
  );
}
