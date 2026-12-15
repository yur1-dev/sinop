import Link from "next/link";

type BtnVariant = "primary" | "ink" | "ghost" | "light";

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition duration-200 ease-out-soft hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-60";

const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-pandan-600 text-white hover:bg-pandan-700 shadow-[0_8px_24px_-10px_rgba(15,122,101,0.6)]",
  ink: "bg-ink text-white hover:bg-ink-2",
  ghost: "border border-line bg-paper text-ink hover:border-ink/20",
  light: "bg-white text-ink hover:bg-mist",
};

export function btnClass(variant: BtnVariant = "primary", extra = "") {
  return `${btnBase} ${btnVariants[variant]} ${extra}`;
}

export function ButtonLink({
  href,
  variant = "primary",
  className = "",
  children,
}: {
  href: string;
  variant?: BtnVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={btnClass(variant, className)}>
      {children}
    </Link>
  );
}

/** Mono bracket label, e.g. [ 01 · FEATURES ] */
export function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`label ${className}`}>[ {children} ]</span>;
}

/** Italic serif accent word inside headlines. Use 1–2 per headline max. */
export function Accent({ children }: { children: React.ReactNode }) {
  return <em className="font-serif font-normal italic tracking-[-0.01em]">{children}</em>;
}

export function SectionHeading({
  label,
  title,
  intro,
  className = "",
  dark = false,
}: {
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div className={`max-w-3xl ${className}`}>
      <Label className={dark ? "!text-white/50" : ""}>{label}</Label>
      <h2 className="mt-4 font-display text-[clamp(2rem,3.2vw+1rem,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
        {title}
      </h2>
      {intro && (
        <p className={`mt-5 max-w-2xl text-[17px] leading-relaxed ${dark ? "text-white/65" : "text-muted"}`}>
          {intro}
        </p>
      )}
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-5 md:px-10 ${className}`}>{children}</div>;
}

export function peso(n: number) {
  return `₱${n.toLocaleString("en-PH")}`;
}
