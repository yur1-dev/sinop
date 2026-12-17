import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { getReport, getShifts } from "@/server/reports";
import { dayLabel, resolveRange } from "@/lib/report-range";
import { peso } from "@/lib/money";
import { Panel } from "@/components/app/ui/form";
import { Banner, EmptyState } from "@/components/app/ui/feedback";
import { Bars, Kpi, ShareRows } from "@/components/app/reports/report-parts";
import { DailyClose, DiscountRows, ShiftCards } from "@/components/app/reports/report-cards";
import { RangeBar } from "@/components/app/reports/range-bar";

export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

const METHOD = { cash: "Cash", gcash: "GCash", maya: "Maya" } as const;
const TYPE = { "dine-in": "Dine-in", takeout: "Takeout", delivery: "Delivery" } as const;
const DISCOUNT = {
  sc: { label: "Senior Citizen", off: "20% off" },
  pwd: { label: "PWD", off: "20% off" },
  promo10: { label: "Promo", off: "10% off" },
  voucher: { label: "Vouchers", off: "" },
} as const;
const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [u, sp] = await Promise.all([requireUser(), searchParams]);
  const limits = limitsFor(u.business.plan);
  const range = resolveRange(pick(sp.range), pick(sp.from), pick(sp.to), limits.reportDays);
  const [r, shifts] = await Promise.all([getReport(u.businessId, range), getShifts(u.businessId, range)]);
  const canLong = Number.isFinite(limits.reportDays) === false;
  const single = range.days.length === 1;
  const exportHref = `/app/reports/export?range=${range.preset}&from=${range.fromYmd}&to=${range.toYmd}`;

  const hours = Array.from({ length: 24 }, (_, h) => r.byHour.find((x) => x.hour === h) ?? { hour: h, orders: 0, sales: 0 });
  const bars = single
    ? hours.map((h) => ({
        label: `${h.hour % 12 || 12}${h.hour < 12 ? "a" : "p"}`,
        value: h.sales,
        tip: `${h.hour % 12 || 12}${h.hour < 12 ? " AM" : " PM"}: ${peso(h.sales)} · ${h.orders} orders`,
        showLabel: h.hour % 3 === 0,
      }))
    : r.byDay.map((d, i) => ({
        label: dayLabel(d.day),
        value: d.sales,
        tip: `${dayLabel(d.day, "long")}: ${peso(d.sales)} · ${d.orders} orders`,
        showLabel: range.days.length <= 7 || i % Math.ceil(range.days.length / 6) === 0,
      }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Reports</h1>
          <p className="mt-1 text-[15px] text-muted">
            {single ? dayLabel(range.fromYmd, "long") : `${dayLabel(range.fromYmd)} to ${dayLabel(range.toYmd)}`} · Manila time
          </p>
        </div>
        {r.totals.orders > 0 && (
          <a href={exportHref} className="inline-flex h-11 items-center rounded-full border border-line bg-paper px-5 text-[14px] font-semibold hover:bg-mist">
            Download CSV
          </a>
        )}
      </div>

      <RangeBar preset={range.preset} canLong={canLong} fromYmd={range.fromYmd} toYmd={range.toYmd} today={new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10)} />

      {!canLong && (
        <Banner status="info" title={`${limits.label} shows the last ${limits.reportDays} days`}>
          Upgrade to Growth for the full history, last 30 days, this month and any date range.
        </Banner>
      )}
      {range.clamped && canLong && <Banner status="info" title="Shortened to one year">Pick a shorter range to see more detail.</Banner>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Sales" value={peso(r.totals.sales)} note={r.totals.discounts ? `after ${peso(r.totals.discounts)} discounts` : undefined} />
        <Kpi label="Orders" value={String(r.totals.orders)} />
        <Kpi label="Average sale" value={peso(r.totals.average)} />
        <Kpi label="Discounts given" value={peso(r.totals.discounts)} note="Senior, PWD and promo" />
      </div>

      {r.totals.orders === 0 ? (
        <Panel>
          <EmptyState title="No sales in this period" body="Sales appear here as soon as the register rings them up." />
        </Panel>
      ) : (
        <>
          <Panel title={single ? "Sales by hour" : "Sales by day"}>
            <Bars data={bars} />
          </Panel>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel title="How customers paid">
              <ShareRows rows={r.byMethod.map((m) => ({ label: METHOD[m.method], orders: m.orders, sales: m.sales })).sort((a, b) => b.sales - a.sales)} />
            </Panel>
            <Panel title="Order type">
              <ShareRows rows={r.byType.map((m) => ({ label: TYPE[m.type], orders: m.orders, sales: m.sales })).sort((a, b) => b.sales - a.sales)} />
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Panel title="Best sellers" intro="By sales, top 10.">
              <ol className="divide-y divide-line">
                {r.top.map((i, n) => (
                  <li key={i.name + n} className="flex items-center gap-3 py-2.5">
                    <span className="tnum w-6 shrink-0 text-[13px] text-subtle">{n + 1}</span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{i.name}</span>
                    <span className="tnum shrink-0 text-[13px] text-muted">{i.qty} sold</span>
                    <span className="tnum w-24 shrink-0 text-right text-[15px] font-semibold">{peso(i.sales)}</span>
                  </li>
                ))}
              </ol>
            </Panel>
            <div className="space-y-6">
              <Panel title="Discounts" intro="For your records and BIR. Each Senior/PWD sale keeps the ID number on its receipt.">
                <DiscountRows rows={r.discounts.map((d) => ({ ...d, ...DISCOUNT[d.kind] }))} />
              </Panel>
              <Panel title="By cashier">
                <ShareRows rows={r.byCashier.map((c) => ({ label: c.name, orders: c.orders, sales: c.sales }))} />
              </Panel>
            </div>
          </div>

          {!single && (
            <Panel title="Daily close" intro="What came in each day. Tap a day to see cash and e-wallet totals.">
              <DailyClose days={[...r.byDay].reverse()} />
            </Panel>
          )}
        </>
      )}

      <Panel title="Shifts" intro="Did the cash drawer match? One card for each shift.">
        <ShiftCards shifts={shifts} />
      </Panel>
    </div>
  );
}
