"use client";

import { Delete } from "lucide-react";

/**
 * Cash tender keypad. Works in whole pesos; emits centavos.
 * 72px keys, thumbs-friendly on a 10" tablet.
 */
export function NumPad({ value, onChange }: { value: number; onChange: (centavos: number) => void }) {
  const pesos = Math.floor(value / 100);

  function press(k: string) {
    if (k === "back") return onChange(Math.floor(pesos / 10) * 100);
    if (k === "clear") return onChange(0);
    const next = Number(`${pesos === 0 ? "" : pesos}${k}`);
    if (next > 999_999) return;
    onChange(next * 100);
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="Cash received keypad">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => press(k)}
          aria-label={k === "back" ? "Backspace" : k === "clear" ? "Clear" : k}
          className={`flex h-[60px] items-center justify-center rounded-2xl text-[22px] font-semibold transition active:scale-95 sm:h-[72px] ${
            k === "clear" ? "bg-mist text-[15px] text-muted hover:bg-line" : "bg-mist text-ink hover:bg-line"
          }`}
        >
          {k === "back" ? <Delete className="size-6" /> : k === "clear" ? "Clear" : k}
        </button>
      ))}
    </div>
  );
}
