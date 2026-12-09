"use client";

import { useEffect, useRef } from "react";
import { motionReduced } from "@/lib/motionPref";

/**
 * Occasio cursor companion: the system cursor stays visible (accessibility); a ring trails it and snaps around
 * interactive elements ("lock-on"), with a small celebration burst on click.
 * Fine pointers only (mouse/trackpad); text fields keep the native caret; bursts respect reduced motion.
 */
const INTERACTIVE = 'a, button, [role="tab"], [role="radio"], summary, select, .spotlight';
const BURST_COLORS = ["#5b9dff", "#ffb400", "#ff7a8a", "#4fd6c6"];

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fine pointers only; respect users who rely on their own high-contrast / forced-colour system cursor.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-contrast: more), (forced-colors: active)").matches) return;
    const reduced = motionReduced();
    const d = dot.current;
    const r = ring.current;
    if (!d || !r) return;
    document.documentElement.classList.add("has-cursor");

    let x = -100;
    let y = -100;
    let rx = -100;
    let ry = -100;
    let rw = 32;
    let rh = 32;
    let target: HTMLElement | null = null;
    // cached geometry of the locked target (measured on hover/scroll/resize, never per frame)
    let box = { x: 0, y: 0, w: 0, h: 0, radius: 999 };
    let raf = 0;
    let running = false;
    let shown = false;

    const measure = () => {
      if (!target || !target.isConnected) return;
      const b = target.getBoundingClientRect();
      box = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width + 10, h: b.height + 10, radius: box.radius };
    };
    const wake = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const loop = () => {
      let tx = x;
      let ty = y;
      let tw = 32;
      let th = 32;
      let radius = 999;
      if (target) {
        tx = box.x;
        ty = box.y;
        tw = box.w;
        th = box.h;
        radius = box.radius;
      }
      const k = reduced ? 1 : target ? 0.3 : 0.22;
      rx += (tx - rx) * k;
      ry += (ty - ry) * k;
      rw += (tw - rw) * k;
      rh += (th - rh) * k;
      d.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      r.style.transform = `translate3d(${rx - rw / 2}px, ${ry - rh / 2}px, 0)`;
      r.style.width = `${rw}px`;
      r.style.height = `${rh}px`;
      r.style.borderRadius = `${Math.min(radius, Math.max(rw, rh) / 2)}px`;
      // go idle once the ring has caught up (no work while the mouse is still)
      if (Math.abs(tx - rx) < 0.3 && Math.abs(ty - ry) < 0.3 && Math.abs(tw - rw) < 0.3 && Math.abs(th - rh) < 0.3) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      x = e.clientX;
      y = e.clientY;
      wake();
      if (!shown) {
        shown = true;
        rx = x;
        ry = y;
        d.style.opacity = "1";
        r.style.opacity = "1";
      }
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      const isText = !!t.closest('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]');
      const el = isText ? null : t.closest<HTMLElement>(INTERACTIVE);
      if (el !== target) {
        target = el;
        if (el) {
          box.radius = (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8) + 5;
          measure();
        }
        wake();
      }
      const state = isText ? "text" : el ? "lock" : "";
      r.dataset.state = state;
      d.dataset.state = state;
    };
    const onLeave = () => {
      shown = false;
      d.style.opacity = "0";
      r.style.opacity = "0";
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || reduced) return;
      for (let i = 0; i < 10; i++) {
        const p = document.createElement("span");
        p.className = "cursor-spark";
        p.style.left = `${e.clientX}px`;
        p.style.top = `${e.clientY}px`;
        p.style.background = BURST_COLORS[i % 4];
        document.body.appendChild(p);
        const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 18 + Math.random() * 16;
        const anim = p.animate(
          [
            { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist}px)) scale(0.3)`, opacity: 0 },
          ],
          { duration: 520 + Math.random() * 200, easing: "cubic-bezier(.15,.9,.3,1)" },
        );
        anim.onfinish = () => p.remove();
      }
    };

    const onScroll = () => {
      if (target) {
        measure();
        wake();
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown, { passive: true });
    wake();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} aria-hidden className="cursor-ring" />
      <div ref={dot} aria-hidden className="cursor-dot" />
    </>
  );
}
