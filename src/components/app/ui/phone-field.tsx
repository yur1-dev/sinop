"use client";

import { useRef, useState } from "react";

/** What the person types after +63: digits only, no leading 0, no repeated 63. */
function national(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("63") && d.length > 10) d = d.slice(2);
  else if (raw.trim().startsWith("+63")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

/** 917 123 4567 */
function pretty(d: string): string {
  return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
}

function problem(d: string): string {
  if (!d) return "";
  if (/^9\d{9}$/.test(d)) return ""; // mobile
  if (/^[2-8]\d{8,9}$/.test(d)) return ""; // landline with area code
  return "Enter your number after +63, like 917 123 4567.";
}

/**
 * Philippine phone field with a fixed +63. The person types 917 123 4567; the form submits +639171234567.
 * `defaultValue` can be any saved format (09171234567, +639171234567, 639171234567).
 */
export function PhoneField({
  name,
  defaultValue,
  required,
  onValueChange,
  placeholder = "917 123 4567",
  id,
}: {
  name?: string;
  defaultValue?: string;
  required?: boolean;
  onValueChange?: (full: string) => void;
  placeholder?: string;
  id?: string;
}) {
  const [digits, setDigits] = useState(() => national(defaultValue ?? ""));
  const ref = useRef<HTMLInputElement>(null);
  const full = digits ? `+63${digits}` : "";

  function onChange(raw: string) {
    const d = national(raw);
    setDigits(d);
    ref.current?.setCustomValidity(problem(d));
    onValueChange?.(d ? `+63${d}` : "");
  }

  return (
    <div className="mt-1.5 flex h-12 w-full overflow-hidden rounded-xl border border-line bg-paper transition focus-within:border-pandan-600 focus-within:ring-4 focus-within:ring-pandan-600/10 has-[input[aria-invalid=true]]:border-danger">
      <span className="inline-flex shrink-0 items-center border-r border-line bg-mist px-3.5 text-[16px] font-semibold text-muted" aria-hidden>
        +63
      </span>
      <input
        ref={ref}
        id={id}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        required={required}
        value={pretty(digits)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Mobile number after +63"
        className="min-w-0 flex-1 bg-transparent px-3.5 text-[16px] text-ink outline-none placeholder:text-subtle"
      />
      {name && <input type="hidden" name={name} value={full} />}
    </div>
  );
}
