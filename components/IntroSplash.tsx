"use client";

import { useEffect, useRef, useState } from "react";
import { motionReduced } from "@/lib/motionPref";

/**
 * Plays the official animated logo once per session over the night background, then fades into the page.
 * Skippable (click, Esc, any key); never shown under prefers-reduced-motion; capped at 5s if the video stalls.
 */
export function IntroSplash() {
  const [state, setState] = useState<"hidden" | "playing" | "leaving">("hidden");
  const decided = useRef(false);
  const skipRef = useRef<HTMLButtonElement>(null);

  // decide once per mount (ref guard survives React's dev double-invoke of effects)
  useEffect(() => {
    if (decided.current) return;
    decided.current = true;
    if (motionReduced()) return;
    try {
      if (sessionStorage.getItem("occasio-intro")) return;
      sessionStorage.setItem("occasio-intro", "1");
    } catch {
      return;
    }
    setState("playing");
  }, []);

  useEffect(() => {
    if (state !== "playing") return;
    skipRef.current?.focus({ preventScroll: true });
    const t = setTimeout(() => leave(), 5200);
    const onKey = () => leave();
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [state]);

  const leave = () => {
    setState((s) => (s === "hidden" ? s : "leaving"));
    setTimeout(() => setState("hidden"), 600);
  };

  if (state === "hidden") return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Occasio intro"
      onClick={leave}
      className={`fixed inset-0 z-[60] grid cursor-pointer place-items-center bg-[#0f0d24] transition-opacity duration-500 ${state === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"}`}
    >
      <div aria-hidden className="absolute left-1/2 top-1/2 h-[30rem] w-[50rem] max-w-[120vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(91,157,255,.25),transparent)]" />
      <video
        className="relative w-[min(1100px,140vw)] max-w-none"
        src="/brand/occasio-logo-anim.webm"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={() => setTimeout(leave, 350)}
      />
      <button ref={skipRef} onClick={leave} className="absolute bottom-8 right-8 rounded-full px-4 py-2 text-sm font-bold text-[#c3c0e0] ring-1 ring-[#ffffff33] hover:text-[#ffffff]">
        Skip intro
      </button>
    </div>
  );
}
