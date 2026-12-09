"use client";

/**
 * Motion primitives for the marketing site.
 * Performance rules: transform/opacity only, canvas pauses when off-screen or tab hidden,
 * everything is disabled under prefers-reduced-motion.
 */
import { useEffect, useRef } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { lowPowerDevice, useMotionReduced } from "@/lib/motionPref";

/* ---------------- Fireworks (hero backdrop) ---------------- */

const FW_COLORS = ["#5b9dff", "#ffb400", "#ff7a8a", "#4fd6c6", "#ffffff"];

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; r: number };
type Rocket = { x: number; y: number; vy: number; tx: number; ty: number; c: string };

export function Fireworks({ className = "", intensity = 1 }: { className?: string; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useMotionReduced();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced || lowPowerDevice()) return;
    // phones: half as many launches
    const rate = intensity * (window.innerWidth < 768 ? 0.5 : 1);
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    let w = 0;
    let h = 0;
    const dpr = 1; // sparks are soft dots: 1x is visually identical and far cheaper
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let nextLaunch = 300;

    const launch = () => {
      const c = FW_COLORS[Math.floor(Math.random() * 4)];
      // keep bursts clear of the headline: right side on wide screens, upper sky on narrow ones
      const wide = w >= 1024;
      const tx = wide ? w * (0.5 + Math.random() * 0.46) : w * (0.1 + Math.random() * 0.8);
      const ty = wide ? h * (0.08 + Math.random() * 0.3) : h * (0.04 + Math.random() * 0.14);
      rockets.push({ x: tx + (Math.random() - 0.5) * 40, y: h + 10, vy: -(h * 0.0011 + Math.random() * 0.25), tx, ty, c });
    };
    const burst = (x: number, y: number, c: string) => {
      const n = 30 + Math.floor(Math.random() * 12);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
        const sp = 0.05 + Math.random() * 0.11;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 1300 + Math.random() * 900, c: Math.random() < 0.2 ? "#ffffff" : c, r: 1.6 + Math.random() * 1.6 });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.18)"; // trails fade
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      nextLaunch -= dt;
      if (nextLaunch <= 0 && rockets.length < 2 && sparks.length < 160) {
        launch();
        nextLaunch = (1400 + Math.random() * 1600) / rate;
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy * dt;
        ctx.fillStyle = r.c;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(r.x, r.y, 2.2, 9);
        if (r.y <= r.ty) {
          burst(r.x, r.y, r.c);
          rockets.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.max) {
          sparks.splice(i, 1);
          continue;
        }
        s.vy += 0.00006 * dt; // gravity
        s.vx *= 0.992;
        s.vy *= 0.992;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const a = Math.max(0, 1 - s.life / s.max);
        ctx.fillStyle = s.c;
        ctx.globalAlpha = a;
        ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2); // squares at this size read as dots, no path cost
      }
      ctx.globalAlpha = 1;
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting && !document.hidden;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(canvas);
    const onVis = () => {
      const was = visible;
      visible = !document.hidden;
      if (visible && !was) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [reduced, intensity]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} />;
}

/* ---------------- Reveal on scroll ---------------- */

export function Reveal({ children, delay = 0, y = 24, className = "" }: { children: React.ReactNode; delay?: number; y?: number; className?: string }) {
  const reduced = useMotionReduced();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- Word-by-word headline reveal ---------------- */

export function WordReveal({ text, className = "", delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduced = useMotionReduced();
  const words = text.split(" ");
  if (reduced) return <span className={className}>{text}</span>;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.8, delay: delay + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/* ---------------- 3D tilt toward the pointer ---------------- */

export function Tilt({ children, className = "", max = 8 }: { children: React.ReactNode; className?: string; max?: number }) {
  const reduced = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [max, -max]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-max, max]), { stiffness: 150, damping: 18 });
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- Pointer spotlight (sets CSS vars for .spotlight) ---------------- */

export function SpotlightGroup({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={className}
      onPointerMove={(e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>(".spotlight");
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}

/* ---------------- Infinite marquee ---------------- */

export function Marquee({ items }: { items: React.ReactNode[] }) {
  return (
    <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
      <div className="marquee flex w-max gap-3 py-1">
        {[...items, ...items].map((it, i) => (
          <div key={i} aria-hidden={i >= items.length} className="shrink-0">
            {it}
          </div>
        ))}
      </div>
    </div>
  );
}
