"use client";

import { useCallback, useEffect, useState } from "react";

export type Mode = "user" | "judge";
const KEY = "occasio-mode";
const EVT = "occasio-mode-change";

/** View mode shared across pages and components (localStorage + same-tab event). ?view=judge forces Judge view. */
export function useMode(): [Mode, (m: Mode) => void] {
  const [mode, setState] = useState<Mode>("user");
  useEffect(() => {
    const read = () => {
      const url = new URLSearchParams(window.location.search).get("view");
      const saved = localStorage.getItem(KEY);
      setState(url === "judge" || url === "user" ? (url as Mode) : saved === "judge" ? "judge" : "user");
    };
    read();
    const onChange = () => setState(localStorage.getItem(KEY) === "judge" ? "judge" : "user");
    window.addEventListener(EVT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(EVT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);
  const setMode = useCallback((m: Mode) => {
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* ignore */
    }
    setState(m);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [mode, setMode];
}
