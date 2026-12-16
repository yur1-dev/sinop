import { ArrowDownRight, ArrowUpRight } from "lucide-react";

/**
 * KPI tile: label, hero number, delta vs comparison. Not a chart, so no hover layer.
 * Delta is colored by meaning (up = good unless `invert`), always with an arrow + text.
 */
export function StatCard({
  label,
  value,
  delta,
  compareLabel = "vs last week",
  invert,
  dark,
  children,
}: {
  label: string;
  value: string;
  delta?: number; // fraction, e.g. 0.124
  compareLabel?: string;
  invert?: boolean;
  dark?: boolean;
  children?: React.ReactNode;
}) {
  const up = (delta ?? 0) >= 0;
  const good = invert ? !up : up;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <div
      className={`flex min-w-0 flex-col rounded-2xl border p-4 sm:p-5 ${
        dark ? "border-white/[0.06] bg-night-2 text-white" : "border-line bg-paper"
      }`}
    >
      <p className={`text-[13px] font-medium ${dark ? "text-white/55" : "text-muted"}`}>{label}</p>
      <p className="tnum mt-2 truncate font-display text-[28px] font-semibold leading-none tracking-[-0.03em] sm:text-[32px]">
        {value}
      </p>
      {delta !== undefined && (
        <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[12px]">
          <span
            className={`inline-flex items-center gap-0.5 font-semibold ${
              good ? (dark ? "text-mint" : "text-pandan-600") : dark ? "text-[#ff8a8e]" : "text-danger"
            }`}
          >
            <Arrow className="size-3.5" aria-hidden />
            {Math.abs(delta * 100).toFixed(1)}%
          </span>
          <span className={dark ? "text-white/45" : "text-subtle"}>{compareLabel}</span>
        </p>
      )}
      {children}
    </div>
  );
}
