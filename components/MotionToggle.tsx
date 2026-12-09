"use client";

import { setMotionOff, useMotionReduced } from "@/lib/motionPref";

/** In-app switch to stop decorative motion (fireworks, intro, animations), independent of the OS setting. */
export function MotionToggle({ className = "" }: { className?: string }) {
  const reduced = useMotionReduced();
  return (
    <button type="button" aria-pressed={!reduced} onClick={() => setMotionOff(!reduced)} className={`rounded-full px-3 py-1.5 text-sm font-bold ring-1 ring-current/30 transition-colors hover:bg-white/10 ${className}`}>
      Motion: {reduced ? "off" : "on"}
    </button>
  );
}
