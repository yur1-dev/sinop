import { forwardRef } from "react";

export type ButtonVariant = "primary" | "ink" | "ghost" | "soft" | "danger" | "quiet";
export type ButtonSize = "sm" | "md" | "lg" | "xl";

const base =
  "inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold transition duration-150 ease-out-soft active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pandan-600";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-pandan-600 text-white hover:bg-pandan-700",
  ink: "bg-ink text-on-ink hover:bg-ink-2",
  ghost: "border border-line bg-paper text-ink hover:border-ink/20 hover:bg-mist",
  soft: "bg-mist text-ink hover:bg-line",
  danger: "bg-danger text-white hover:brightness-95",
  quiet: "text-ink-2 hover:bg-mist",
};

// Heights: sm 36 (dense desktop only) · md 44 (min touch) · lg 56 (primary POS actions) · xl 64 (Charge)
const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13px]",
  md: "h-11 px-4 text-[14px]",
  lg: "h-14 px-6 text-[16px]",
  xl: "h-16 px-7 text-[18px]",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`;
}

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", className = "", type = "button", ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest} />;
});

/** Square icon-only button. Always pass aria-label. */
export function IconButton({
  className = "",
  size = "md",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { size?: "md" | "lg"; "aria-label": string }) {
  const s = size === "lg" ? "size-14" : "size-11";
  return (
    <button
      type="button"
      className={`inline-flex ${s} shrink-0 items-center justify-center rounded-full border border-line bg-paper text-ink transition hover:bg-mist active:scale-95 disabled:opacity-40 ${className}`}
      {...rest}
    />
  );
}
