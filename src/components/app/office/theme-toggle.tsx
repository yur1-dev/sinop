"use client";

import { useEffect, useState } from "react";
import { Moon, Smartphone, Sun } from "lucide-react";
import { useT } from "@/components/app/lang-provider";
import type { Key } from "@/lib/i18n";

type Mode = "auto" | "light" | "dark";
const OPTIONS: { id: Mode; label: Key; Icon: typeof Sun }[] = [
  { id: "auto", label: "theme.auto", Icon: Smartphone },
  { id: "light", label: "theme.light", Icon: Sun },
  { id: "dark", label: "theme.dark", Icon: Moon },
];

/** Light / dark / follow the phone. Saved on this device. */
export function ThemeToggle() {
  const t = useT();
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
            {t(label)}
          </button>
        );
      })}
    </div>
  );
}
