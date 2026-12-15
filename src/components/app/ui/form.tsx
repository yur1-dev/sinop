"use client";

import { useFormStatus } from "react-dom";
import { ChevronDown, Loader2 } from "lucide-react";
import { buttonClass, type ButtonSize, type ButtonVariant } from "./button";
import { Banner } from "./feedback";

export const inputClass =
  "mt-1.5 block h-12 w-full rounded-xl border border-line bg-white px-3.5 text-[16px] text-ink outline-none transition placeholder:text-subtle focus:border-pandan-600 focus:ring-4 focus:ring-pandan-600/10 disabled:bg-mist";

const selectBase =
  "block w-full cursor-pointer appearance-none rounded-xl border border-line bg-white text-ink outline-none transition hover:border-pandan-600/40 focus:border-pandan-600 focus:ring-4 focus:ring-pandan-600/10 disabled:cursor-not-allowed disabled:bg-mist";

/**
 * The one dropdown used everywhere. It is a real <select>, so phones open their own easy picker,
 * but it looks the same on every screen: same height, border, focus ring and chevron as the text inputs.
 *  - default: full-width, sits under a <Field> label
 *  - inline: no top margin, for rows and toolbars
 *  - compact: shorter, for tables
 */
export function Select({
  inline,
  compact,
  wrapperClassName = "",
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { inline?: boolean; compact?: boolean; wrapperClassName?: string }) {
  return (
    <div className={`relative ${inline ? "" : "mt-1.5"} ${wrapperClassName}`}>
      <select
        {...props}
        className={`${selectBase} ${compact ? "h-11 pl-3 pr-9 text-[14px]" : "h-12 pl-3.5 pr-10 text-[16px]"} ${className}`}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted ${compact ? "right-3 size-4" : "right-3.5 size-[18px]"}`} />
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-[14px] font-medium text-ink">
      {label}
      {children}
      {hint && <span className="mt-1 block text-[12px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function SubmitButton({
  children,
  variant = "primary",
  size = "lg",
  className = "",
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={buttonClass(variant, size, className)}>
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function FormMessage({ state }: { state: { error?: string; message?: string } }) {
  if (state.error) return <Banner status="danger" title={state.error} />;
  if (state.message) return <Banner status="success" title={state.message} />;
  return null;
}

/** White card used for every back-office section. */
export function Panel({ title, intro, children, actions }: { title?: string; intro?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      {(title || actions) && (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em]">{title}</h2>}
            {intro && <p className="mt-1 text-[14px] text-muted">{intro}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
