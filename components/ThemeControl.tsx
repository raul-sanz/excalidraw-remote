"use client";

import { useEffect, useState } from "react";

type Mode = "light" | "dark" | "system";

const STORAGE_KEY = "draw-theme";

function resolve(mode: Mode): "light" | "dark" {
  if (mode !== "system") return mode;
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

export function applyTheme(mode: Mode) {
  document.documentElement.dataset.theme = resolve(mode);
}

const OPTIONS: { mode: Mode; icon: string; label: string }[] = [
  { mode: "light", icon: "☀️", label: "Claro" },
  { mode: "dark", icon: "🌙", label: "Oscuro" },
  { mode: "system", icon: "🖥️", label: "Sistema" },
];

export default function ThemeControl() {
  const [mode, setMode] = useState<Mode>(() => {
    if (typeof window === "undefined") return "system";
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" || stored === "system"
      ? stored
      : "system";
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => {
      if ((localStorage.getItem(STORAGE_KEY) || "system") === "system") {
        applyTheme("system");
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  function pick(next: Mode) {
    setMode(next);
    localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  }

  return (
    <div className="theme-segmented" role="group" aria-label="Tema de color">
      {OPTIONS.map((o) => (
        <button
          key={o.mode}
          type="button"
          aria-pressed={mode === o.mode}
          title={o.label}
          onClick={() => pick(o.mode)}
        >
          {o.icon} <span className="theme-label">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
