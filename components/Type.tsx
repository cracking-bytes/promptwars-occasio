"use client";

/**
 * Type motion for the marketing site.
 * - <Unfold>: a heading whose letters rise and "unfold" along Kalnia's width + weight axes.
 * - <Soft>: a block (paragraph, list, button row) that rises out of a soft blur.
 * Both play once: on load (`onLoad`) or when scrolled into view. The text is in the DOM from the first render
 * (screen readers get it whole); motion is CSS only and switched off by prefers-reduced-motion,
 * the in-app "Motion: off" switch, and when JavaScript doesn't run (see the <noscript> rule in the root layout).
 */
import { createElement, useEffect, useRef, useState } from "react";

function useGo<T extends HTMLElement>(onLoad: boolean) {
  const ref = useRef<T>(null);
  const [go, setGo] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (onLoad || typeof IntersectionObserver === "undefined") {
      const id = requestAnimationFrame(() => setGo(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setGo(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onLoad]);
  return [ref, go] as const;
}

type Tag = "h1" | "h2" | "h3" | "p" | "span";

export function Unfold({
  text,
  as = "h2",
  className = "",
  delay = 0,
  onLoad = false,
  id,
  colors,
}: {
  text: string;
  /** optional per-letter colours, cycled */
  colors?: string[];
  as?: Tag;
  className?: string;
  /** ms before the first letter */
  delay?: number;
  onLoad?: boolean;
  id?: string;
}) {
  const [ref, go] = useGo<HTMLElement>(onLoad);
  let i = 0;
  const words = text.split(" ");
  return createElement(
    as,
    { ref, id, className: `unfold ${go ? "unfold-go" : "unfold-wait"} ${className}`, style: { "--d": `${delay}ms` } as React.CSSProperties },
    <span className="sr-only">{text}</span>,
    <span aria-hidden>
      {words.map((w, wi) => (
        <span key={wi}>
          <span className="inline-block whitespace-nowrap">
            {[...w].map((c, ci) => (
              <span key={ci} className="ch" style={{ "--i": i, color: colors?.[i++ % colors.length] } as React.CSSProperties}>
                {c}
              </span>
            ))}
          </span>
          {wi < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>,
  );
}

export function Soft({
  children,
  as = "div",
  className = "",
  delay = 0,
  onLoad = false,
}: {
  children: React.ReactNode;
  as?: Tag | "div" | "ul" | "ol" | "li";
  className?: string;
  delay?: number;
  onLoad?: boolean;
}) {
  const [ref, go] = useGo<HTMLElement>(onLoad);
  return createElement(as, { ref, className: `${go ? "soft-go" : "soft-wait"} ${className}`, style: { "--d": `${delay}ms` } as React.CSSProperties }, children);
}
