import Link from "next/link";

type BtnVariant = "primary" | "ink" | "ghost" | "light";

const btnBase =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition duration-200 ease-out-soft hover:-translate-y-px active:translate-y-0 disabled:pointer-events-none disabled:opacity-60";

const btnVariants: Record<BtnVariant, string> = {
  primary: "bg-pandan-600 text-white hover:bg-pandan-700 shadow-[0_8px_24px_-10px_rgba(15,122,101,0.6)]",
  ink: "bg-ink text-on-ink hover:bg-ink-2",
  ghost: "border border-line bg-paper text-ink hover:border-ink/20",
  light: "bg-white text-night hover:bg-white/90",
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
  // "03 · Who it is for" becomes  [ 03 ] ——— WHO IT IS FOR
  const [num, ...rest] = label.split(" · ");
  const name = rest.join(" · ");
  return (
    <div className={`max-w-3xl ${className}`}>
      <div className="flex items-center gap-3">
        <span className={`label ${dark ? "!text-mint" : "!text-ink"}`}>[ {num} ]</span>
        <span aria-hidden className={`h-px w-10 ${dark ? "bg-white/25" : "bg-ink/25"}`} />
        <span className={`label ${dark ? "!text-white/50" : ""}`}>{name}</span>
      </div>
      <h2 className="mt-5 font-display text-[clamp(2rem,3.2vw+1rem,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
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

/**
 * A mono annotation with a leader line ending in a small square, like a drawing callout.
 * Position it with absolute classes from the parent. `dir` is which way the line runs from the box.
 */
export function Callout({ children, dir = "r", len = 56, className = "" }: { children: React.ReactNode; dir?: "l" | "r" | "d"; len?: number; className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none flex items-center ${dir === "l" ? "flex-row-reverse" : dir === "d" ? "flex-col" : ""} ${className}`}>
      <span className="max-w-[210px] border border-ink bg-paper px-2.5 py-2 font-mono text-[10px] font-medium uppercase leading-[1.5] tracking-[0.06em] text-ink">{children}</span>
      <span className={dir === "d" ? "w-px bg-ink" : "h-px bg-ink"} style={dir === "d" ? { height: len } : { width: len }} />
      <span className="size-2 bg-ink" />
    </div>
  );
}

export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1200px] px-5 md:px-10 ${className}`}>{children}</div>;
}

export function peso(n: number) {
  return `₱${n.toLocaleString("en-PH")}`;
}
