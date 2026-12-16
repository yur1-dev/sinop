"use client";

import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { HOURLY, KPIS, PAYMENT_MIX, TOP_ITEMS } from "@/lib/demo-data";
import { peso } from "@/lib/money";
import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/app/ui/button";
import { Segmented } from "@/components/app/ui/controls";
import { StatCard } from "@/components/app/ui/stat-card";
import { StatusBadge } from "@/components/app/ui/feedback";
import { AreaChart, BarList, StackedBar } from "@/components/app/charts";

type Range = "today" | "7d" | "30d";

function delta(a: number, b: number) {
  return (a - b) / b;
}

export function ReportsScreen() {
  const [range, setRange] = useState<Range>("today");
  return (
    <AppShell
      title="Reports"
      actions={
        <Button variant="ghost">
          <Download className="size-4" /> <span className="hidden sm:inline">Export CSV</span>
        </Button>
      }
    >
      <div className="space-y-4 p-4 sm:space-y-6 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:w-80">
            <Segmented<Range>
              label="Date range"
              value={range}
              onChange={setRange}
              options={[
                { value: "today", label: "Today" },
                { value: "7d", label: "7 days" },
                { value: "30d", label: "30 days" },
              ]}
            />
          </div>
          <p className="text-[13px] text-muted">Mon, Dec 15 · compared with last Monday{range !== "today" && " (demo shows today's data)"}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Net sales" value={peso(KPIS.netSales, { decimals: false })} delta={delta(KPIS.netSales, KPIS.netSalesPrev)} compareLabel="vs last Mon" />
          <StatCard label="Orders" value={String(KPIS.orders)} delta={delta(KPIS.orders, KPIS.ordersPrev)} compareLabel="vs last Mon" />
          <StatCard label="Average ticket" value={peso(KPIS.avgTicket, { decimals: false })} delta={delta(KPIS.avgTicket, KPIS.avgTicketPrev)} compareLabel="vs last Mon" />
          <StatCard label="Gross margin" value={`${Math.round(KPIS.grossMargin * 100)}%`}>
            <p className="mt-2 text-[12px] text-subtle">From recipe costs</p>
          </StatCard>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
          <section className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-6">
            <div className="mb-6 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em]">Net sales by hour</h2>
              <span className="text-[12px] text-subtle">7 AM – now</span>
            </div>
            <AreaChart data={HOURLY} label="Net sales by hour today, peaking at 9 AM" />
          </section>

          <section className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-6">
            <h2 className="mb-6 font-display text-[18px] font-semibold tracking-[-0.02em]">Top items</h2>
            <BarList
              label="Top 5 items by sales"
              rows={TOP_ITEMS.map((t) => ({ name: t.name, value: t.sales, sub: `${t.qty} sold` }))}
            />
          </section>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_1.6fr]">
          <section className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-6">
            <h2 className="mb-6 font-display text-[18px] font-semibold tracking-[-0.02em]">Payment mix</h2>
            <StackedBar label="Payments by method" parts={PAYMENT_MIX} />
          </section>

          <section className="min-w-0 rounded-2xl border border-line bg-paper p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h2 className="font-display text-[18px] font-semibold tracking-[-0.02em]">Shift 1 close</h2>
                <StatusBadge status="success">Sakto ang kaha</StatusBadge>
              </div>
              <Button variant="ghost" size="sm">
                <Printer className="size-4" /> Print X-reading
              </Button>
            </div>
            <dl className="grid grid-cols-1 gap-x-8 text-[14px] sm:grid-cols-2">
              {[
                ["Starting cash", peso(200000)],
                ["Cash sales", peso(921000)],
                ["Paid-in", peso(0)],
                ["Paid-out (ice, LPG)", `−${peso(120000)}`],
                ["Expected in drawer", peso(1001000)],
                ["Counted", peso(1001000)],
                ["Voids", "1 · ₱165.00"],
                ["Variance", peso(0)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-line py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="tnum font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
