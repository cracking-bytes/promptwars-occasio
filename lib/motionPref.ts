"use client";

import { useEffect, useState } from "react";

const KEY = "occasio-motion";
const EVT = "occasio-motion-change";

/** True when motion should be reduced: the OS setting OR the in-app "Motion: off" switch. */
export function motionReduced(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || localStorage.getItem(KEY) === "off";
}

export function setMotionOff(off: boolean) {
  try {
    localStorage.setItem(KEY, off ? "off" : "on");
  } catch {
    /* storage unavailable */
  }
  document.documentElement.classList.toggle("reduce-motion", off);
  window.dispatchEvent(new Event(EVT));
}

/** Reactive version for components. */
export function useMotionReduced(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const update = () => {
      const r = motionReduced();
      setReduced(r);
      document.documentElement.classList.toggle("reduce-motion", localStorage.getItem(KEY) === "off");
    };
    update();
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", update);
    window.addEventListener(EVT, update);
    return () => {
      mq.removeEventListener("change", update);
      window.removeEventListener(EVT, update);
    };
  }, []);
  return reduced;
}

/** Devices where decorative canvas animation should be skipped to save battery and data. */
export function lowPowerDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  return !!nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) || (navigator.hardwareConcurrency || 8) <= 2;
}
