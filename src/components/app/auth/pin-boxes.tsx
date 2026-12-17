"use client";

import { useEffect, useRef, useState } from "react";

/** Four boxes over one real input. With `submitWhenFull`, the form sends itself on the last digit. */
export function PinBoxes({ name, label, autoFocus, submitWhenFull }: { name: string; label: string; autoFocus?: boolean; submitWhenFull?: boolean }) {
  const [value, setValue] = useState("");
  const [long, setLong] = useState(false); // PINs made before the 4-digit rule
  const input = useRef<HTMLInputElement>(null);
  const size = long ? 6 : 4;

  useEffect(() => {
    if (submitWhenFull && !long && value.length === 4) input.current?.form?.requestSubmit();
  }, [value, long, submitWhenFull]);

  // React clears the form after each try; keep the boxes in step.
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setValue("");
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  return (
    <div>
      <p className="text-center text-[14px] font-medium">{label}</p>
      <div className="relative mx-auto mt-2 flex w-fit gap-2">
        {Array.from({ length: size }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`flex h-14 items-center justify-center rounded-2xl border-2 bg-mist transition ${long ? "w-10" : "w-14"} ${i === value.length ? "border-pandan-600" : "border-line"}`}
          >
            {i < value.length && <span className="size-3.5 rounded-full bg-ink" />}
          </span>
        ))}
        <input
          ref={input}
          name={name}
          type="password"
          inputMode="numeric"
          aria-label={label}
          autoComplete="off"
          autoFocus={autoFocus}
          required
          pattern={long ? "\\d{4,6}" : "\\d{4}"}
          maxLength={size}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, size))}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      {submitWhenFull && (
        <button type="button" onClick={() => { setLong(!long); setValue(""); input.current?.focus(); }} className="mx-auto mt-1 block min-h-11 px-4 text-[13px] text-muted underline">
          {long ? "My PIN has 4 digits" : "My old PIN is longer"}
        </button>
      )}
    </div>
  );
}
