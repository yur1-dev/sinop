"use client";

/** On/off switch with a 44px tap target. Label is required for screen readers. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none disabled:opacity-45"
    >
      <span className={`relative h-7 w-11 rounded-full transition duration-200 group-focus-visible:ring-2 group-focus-visible:ring-pandan-600 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-paper ${checked ? "bg-pandan-600" : "bg-line"}`}>
        <span
          className={`absolute left-0 top-0.5 size-6 rounded-full bg-[#fff] shadow-[0_1px_3px_rgba(14,17,22,0.25)] transition-transform duration-200 ease-out-soft ${
            checked ? "translate-x-[18px]" : "translate-x-0.5"
          }`}
        />
      </span>
    </button>
  );
}
