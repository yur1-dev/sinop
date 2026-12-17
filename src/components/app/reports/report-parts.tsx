import { peso } from "@/lib/money";

export function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-5">
      <p className="text-[13px] font-medium text-muted">{label}</p>
      <p className={`tnum mt-2 font-display font-semibold leading-none tracking-[-0.03em] sm:text-[30px] ${value.length > 9 ? "text-[21px]" : "text-[26px]"}`}>{value}</p>
      {note && <p className="mt-2 truncate text-[12px] text-muted">{note}</p>}
    </div>
  );
}

/** Plain HTML bars (no chart library, no client JS). Each bar has a text label for screen readers; the daily table below has every number. */
export function Bars({ data, unit = "peso" }: { data: { label: string; value: number; tip: string; showLabel: boolean }[]; unit?: "peso" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <figure>
      <div className="flex items-baseline justify-between text-[12px] text-muted">
        <span>{unit === "peso" ? peso(max, { decimals: false }) : max}</span>
      </div>
      <div className="mt-1 flex h-40 items-end gap-[3px] border-b border-line sm:gap-1" role="img" aria-label={`Bar chart, highest ${peso(max)}`}>
        {data.map((d, i) => (
          <div key={i} className="group relative flex h-full min-w-0 flex-1 items-end" title={d.tip}>
            <div
              className="grow-up w-full rounded-t-[4px] bg-pandan-600 transition-colors group-hover:bg-pandan-700"
              style={{ height: `${d.value > 0 ? Math.max(2, (d.value / max) * 100) : 0}%` }}
            />
            <span className="sr-only">{d.tip}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-[3px] sm:gap-1" aria-hidden>
        {data.map((d, i) => (
          <span key={i} className="relative min-w-0 flex-1 text-center text-[11px] text-muted">
            {d.showLabel && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.label}</span>}
            &nbsp;
          </span>
        ))}
      </div>
    </figure>
  );
}

/** Rows with a share bar: label, count, amount, percent. */
export function ShareRows({ rows }: { rows: { label: string; orders: number; sales: number }[] }) {
  const total = rows.reduce((s, r) => s + r.sales, 0);
  if (rows.length === 0) return <p className="text-[14px] text-muted">No sales in this period.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = total ? Math.round((r.sales / total) * 100) : 0;
        return (
          <li key={r.label}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="font-semibold">{r.label}</span>
              <span className="tnum shrink-0">
                {peso(r.sales)} <span className="text-muted">· {pct}%</span>
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-mist">
              <div className="h-2 rounded-full bg-pandan-600" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-[12px] text-muted">
              {r.orders} {r.orders === 1 ? "order" : "orders"}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
