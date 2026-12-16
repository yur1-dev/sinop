"use client";

import { Minus, Plus } from "lucide-react";

/** Filter / category chip. Rows of chips go in a `.no-scrollbar` horizontal scroller. */
export function Chip({
  active,
  children,
  count,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-semibold transition ${
        active ? "bg-ink text-on-ink" : "bg-mist text-ink-2 hover:bg-line"
      }`}
      {...rest}
    >
      {children}
      {count !== undefined && (
        <span className={`tnum text-[12px] ${active ? "text-white/60" : "text-subtle"}`}>{count}</span>
      )}
    </button>
  );
}

/** Option choice pill used in modifier sheets (size, milk, add-ons). */
export function ChoicePill({
  selected,
  label,
  price,
  disabled,
  onClick,
  multi,
}: {
  selected: boolean;
  label: string;
  price?: string;
  disabled?: boolean;
  onClick: () => void;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-14 items-center justify-between gap-3 rounded-2xl border px-4 text-left text-[15px] transition disabled:opacity-40 ${
        selected
          ? "border-pandan-600 bg-pandan-50 font-semibold text-pandan-900 ring-2 ring-pandan-600/15"
          : "border-line bg-paper text-ink hover:border-ink/20"
      }`}
    >
      <span>{label}</span>
      {price && <span className={`tnum text-[13px] ${selected ? "text-pandan-700" : "text-muted"}`}>{price}</span>}
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  size?: "md" | "lg";
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex w-full rounded-full bg-mist p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 whitespace-nowrap rounded-full px-3 font-semibold transition ${
            size === "lg" ? "h-12 text-[15px]" : "h-9 text-[13px]"
          } ${value === o.value ? "bg-paper text-ink shadow-[0_1px_3px_rgba(14,17,22,0.12)]" : "text-muted hover:text-ink"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function QtyStepper({
  value,
  onChange,
  min = 0,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  label: string;
}) {
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-paper" role="group" aria-label={`${label} quantity`}>
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition hover:bg-mist active:scale-90"
      >
        <Minus className="size-4" />
      </button>
      <span className="tnum w-7 text-center text-[15px] font-semibold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        onClick={() => onChange(value + 1)}
        className="inline-flex size-11 items-center justify-center rounded-full text-ink-2 transition hover:bg-mist active:scale-90"
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}
