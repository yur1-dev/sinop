"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, ChevronDown, Home, LineChart, Package, XCircle } from "lucide-react";
import { ALERTS, DEMO_SHOP, HOURLY, KPIS, PAYMENT_MIX, TOP_ITEMS } from "@/lib/demo-data";
import { peso, pesoCompact } from "@/lib/money";
import { AreaChart, BarList, StackedBar } from "@/components/app/charts";
import { StatCard } from "@/components/app/ui/stat-card";

const alertIcon = {
  warning: { Icon: AlertTriangle, cls: "bg-warning/15 text-warning" },
  danger: { Icon: XCircle, cls: "bg-danger/15 text-[#ff8a8e]" },
  success: { Icon: CheckCircle2, cls: "bg-mint/15 text-mint" },
};

/**
 * Owner's phone view (PWA). Dark "Gabi" theme so it reads well at night and feels distinct
 * from the cashier register. On desktop it renders inside a phone frame for demos.
 */
export function OwnerScreen() {
  const [tab, setTab] = useState<"home" | "sales" | "stock" | "alerts">("home");
  const up = (KPIS.netSales - KPIS.netSalesPrev) / KPIS.netSalesPrev;

  const app = (
    <div className="bg-gabi relative flex h-full min-h-dvh flex-col text-white sm:min-h-0">
      <header className="flex items-center justify-between px-5 pb-2 pt-[max(env(safe-area-inset-top),20px)]">
        <div>
          <p className="text-[13px] text-white/50">Good afternoon, Liza</p>
          <button type="button" className="mt-0.5 inline-flex min-h-11 items-center gap-1 font-display text-[20px] font-semibold tracking-[-0.02em]">
            {DEMO_SHOP.name} <ChevronDown className="size-4 text-white/50" />
          </button>
        </div>
        <button type="button" aria-label="Notifications, 3 new" className="relative inline-flex size-11 items-center justify-center rounded-full bg-white/[0.06]">
          <Bell className="size-5" />
          <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-mint" />
        </button>
      </header>

      <div className="no-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-28 pt-2">
        <section className="rounded-3xl border border-white/[0.06] bg-night-2 p-5">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-white/55">Net sales · today</p>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-mint">
              <span className="live-dot" aria-hidden /> Live
            </span>
          </div>
          <p className="tnum mt-2 font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">{peso(KPIS.netSales, { decimals: false })}</p>
          <p className="mt-2 text-[13px]">
            <span className="font-semibold text-mint">▲ {(up * 100).toFixed(1)}%</span> <span className="text-white/45">vs last Monday</span>
          </p>
          <div className="mt-5">
            <AreaChart data={HOURLY} theme="dark" height={130} label="Net sales by hour today" />
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <StatCard dark label="Orders" value={String(KPIS.orders)} delta={(KPIS.orders - KPIS.ordersPrev) / KPIS.ordersPrev} compareLabel="" />
          <StatCard dark label="Cash in drawer" value={pesoCompact(1001000)} />
          <StatCard dark label="Voids" value={String(KPIS.voids)}>
            <p className="mt-2 text-[12px] text-white/45">₱165 · approved</p>
          </StatCard>
          <StatCard dark label="Needs reorder" value="4 items">
            <p className="mt-2 text-[12px] text-warning">Oat milk, croissant…</p>
          </StatCard>
        </div>

        <section className="rounded-3xl border border-white/[0.06] bg-night-2 p-5">
          <h2 className="mb-4 font-display text-[17px] font-semibold tracking-[-0.02em]">Payments by method</h2>
          <StackedBar parts={PAYMENT_MIX} theme="dark" label="Payments by method" />
        </section>

        <section className="rounded-3xl border border-white/[0.06] bg-night-2 p-5">
          <h2 className="mb-4 font-display text-[17px] font-semibold tracking-[-0.02em]">What happened today</h2>
          <ul className="space-y-3">
            {ALERTS.map((a) => {
              const { Icon, cls } = alertIcon[a.kind];
              return (
                <li key={a.title} className="flex gap-3">
                  <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl ${cls}`}>
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[14px] font-semibold">{a.title}</p>
                      <span className="tnum shrink-0 text-[11px] text-white/40">{a.time}</span>
                    </div>
                    <p className="text-[13px] leading-snug text-white/55">{a.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-3xl border border-white/[0.06] bg-night-2 p-5">
          <h2 className="mb-4 font-display text-[17px] font-semibold tracking-[-0.02em]">Best sellers</h2>
          <BarList theme="dark" label="Top items by sales" rows={TOP_ITEMS.slice(0, 4).map((t) => ({ name: t.name, value: t.sales, sub: `${t.qty} sold` }))} />
        </section>
      </div>

      <nav aria-label="Owner app" className="absolute inset-x-3 bottom-3 grid grid-cols-4 rounded-full border border-white/[0.08] bg-night-3/90 p-1.5 backdrop-blur-xl">
        {(
          [
            ["home", "Home", Home],
            ["sales", "Sales", LineChart],
            ["stock", "Stock", Package],
            ["alerts", "Alerts", Bell],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition ${
              tab === id ? "bg-paper text-ink" : "text-white/55"
            }`}
          >
            <Icon className="size-[18px]" />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#e9ecea] sm:flex sm:items-center sm:justify-center sm:gap-16 sm:p-8">
      {/* phone: full-bleed; ≥640: framed */}
      <div className="sm:h-[860px] sm:w-[400px] sm:shrink-0 sm:overflow-hidden sm:rounded-[52px] sm:border-[10px] sm:border-ink sm:shadow-[0_60px_120px_-40px_rgba(14,17,22,0.6)]">
        {app}
      </div>
      <aside className="hidden max-w-sm lg:block">
        <p className="label">[ Owner app · PWA ]</p>
        <h1 className="mt-4 font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.035em]">
          Watch your shop <em className="font-serif font-normal italic">even when you&apos;re away.</em>
        </h1>
        <p className="mt-4 text-[16px] leading-relaxed text-muted">
          Live sales, cash on hand, voids and low stock. Installs to the home screen from the browser, so there&apos;s no app store wait. Dark theme so it&apos;s easy on the eyes at closing time.
        </p>
        <Link href="/design" className="mt-6 inline-flex min-h-11 items-center text-[14px] font-semibold text-pandan-600 hover:underline">
          ← Back to design system
        </Link>
      </aside>
    </div>
  );
}
