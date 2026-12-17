import type { ShiftDoc } from "@/server/models";
import { peso } from "@/lib/money";

const when = (d: Date) =>
  new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);

/** End-of-shift summary shown right after closing (X/Z-style: sales by method, expected vs counted cash). */
export function ShiftReport({ shift }: { shift: ShiftDoc }) {
  const s = shift.summary;
  const expected = shift.expectedCash ?? 0;
  const counted = shift.countedCash ?? 0;
  const variance = counted - expected;
  const Row = ({ l, r, b }: { l: string; r: string; b?: boolean }) => (
    <div className={`flex justify-between gap-3 py-1.5 ${b ? "font-semibold" : ""}`}>
      <dt className="text-muted">{l}</dt>
      <dd className="tnum">{r}</dd>
    </div>
  );
  return (
    <section className="w-full max-w-md rounded-2xl border border-line bg-paper p-6 text-ink" aria-label="Shift summary">
      <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-pandan-700">Shift closed</p>
      <h2 className="mt-1 font-display text-[22px] font-semibold tracking-[-0.02em]">
        {when(shift.openedAt)} to {shift.closedAt ? when(shift.closedAt) : ""}
      </h2>
      <p className="text-[13px] text-muted">
        Opened by {shift.openedBy.name} · closed by {shift.closedBy?.name ?? "—"}
      </p>
      <dl className="mt-4 divide-y divide-line text-[14px]">
        <Row l="Orders" r={String(s?.orders ?? 0)} />
        <Row l="Cash sales" r={peso(s?.cashSales ?? 0)} />
        <Row l="GCash" r={peso(s?.gcashSales ?? 0)} />
        <Row l="Maya" r={peso(s?.mayaSales ?? 0)} />
        <Row l="Discounts given" r={peso(s?.discounts ?? 0)} />
        <Row l="Total sales" r={peso(s?.sales ?? 0)} b />
      </dl>
      <dl className="mt-4 rounded-xl bg-mist px-4 py-2 text-[14px]">
        <Row l="Starting cash" r={peso(shift.openingCash)} />
        {(shift.moves ?? []).map((m, i) => (
          <Row key={i} l={`${m.type === "in" ? "Cash in" : "Cash out"}: ${m.reason}`} r={`${m.type === "in" ? "+" : "−"}${peso(m.amount)}`} />
        ))}
        <Row l="Expected in drawer" r={peso(expected)} />
        <Row l="Counted" r={peso(counted)} />
        <div className={`flex justify-between gap-3 py-1.5 font-semibold ${variance === 0 ? "text-pandan-700" : "text-danger"}`}>
          <dt>{variance === 0 ? "Cash matches" : variance < 0 ? "Short" : "Over"}</dt>
          <dd className="tnum">{variance === 0 ? "₱0.00" : peso(Math.abs(variance))}</dd>
        </div>
      </dl>
    </section>
  );
}
