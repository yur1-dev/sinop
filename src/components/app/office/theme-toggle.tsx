"use client";

import { useEffect, useState } from "react";
import { Moon, Smartphone, Sun } from "lucide-react";

type Mode = "auto" | "light" | "dark";
const OPTIONS: { id: Mode; label: string; Icon: typeof Sun }[] = [
  { id: "auto", label: "Auto", Icon: Smartphone },
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
];

/** Light / dark / follow the phone. Saved on this device. */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>("auto");
  useEffect(() => {
    try {
      const t = localStorage.getItem("sinop-theme");
      setMode(t === "dark" || t === "light" ? t : "auto");
    } catch {}
  }, []);
  function pick(m: Mode) {
    setMode(m);
    document.documentElement.dataset.theme = m;
    try {
      if (m === "auto") localStorage.removeItem("sinop-theme");
      else localStorage.setItem("sinop-theme", m);
    } catch {}
  }
  return (
    <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-2 sm:max-w-md">
      {OPTIONS.map(({ id, label, Icon }) => {
        const on = mode === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => pick(id)}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl border text-[13px] font-semibold transition ${
              on ? "border-ink bg-ink text-on-ink" : "border-line bg-paper text-ink-2 hover:border-ink/25"
            }`}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </button>
        );
      })}
    </div>
  );
}
