"use client";

import { useRef } from "react";

export function ThemeToggle() {
  const light = useRef<HTMLSpanElement>(null);
  const transition = useRef<Animation | null>(null);

  function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.themeTransition = "";
    root.dataset.theme = next;
    transition.current?.cancel();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      transition.current = light.current?.animate?.(
        [
          { opacity: 0 },
          { opacity: next === "dark" ? 0.19 : 0.14, offset: 0.36 },
          { opacity: 0 },
        ],
        { duration: 520, easing: "ease-in-out" },
      ) ?? null;
    }
    try {
      localStorage.setItem("castro-theme", next);
    } catch {
      // The theme still applies when browser storage is unavailable.
    }
  }

  return (
    <button className="theme-toggle" type="button" onClick={toggleTheme}>
      <span className="theme-option-dark">
        <span className="sr-only">Ativar tema escuro</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <path d="M20.8 14.2A8.8 8.8 0 0 1 9.8 3.2a9 9 0 1 0 11 11Z" />
        </svg>
      </span>
      <span className="theme-option-light">
        <span className="sr-only">Ativar tema claro</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </svg>
      </span>
      <span className="theme-transition-light" ref={light} aria-hidden="true" />
    </button>
  );
}
