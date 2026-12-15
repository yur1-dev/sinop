"use client";

import { useMemo, useState } from "react";
import { PackagePlus, SlidersHorizontal } from "lucide-react";
import type { StockItem } from "@/types/pos";
import { STOCK } from "@/lib/demo-data";
import { peso, pesoCompact } from "@/lib/money";
import { AppShell } from "@/components/app/app-shell";
import { Button } from "@/components/app/ui/button";
import { Chip } from "@/components/app/ui/controls";
import { StatusBadge, type Status } from "@/components/app/ui/feedback";
import { StatCard } from "@/components/app/ui/stat-card";

function level(s: StockItem): { status: Status; label: string } {
  if (s.onHand <= s.reorderAt * 0.5) return { status: "danger", label: "Critical" };
  if (s.onHand <= s.reorderAt) return { status: "warning", label: "Reorder" };
  return { status: "success", label: "OK" };
}

function qty(n: number, unit: StockItem["unit"]) {
  if (unit === "g" && n >= 1000) return `${(n / 1000).toFixed(n % 1000 ? 2 : 0)} kg`;
  if (unit === "ml" && n >= 1000) return `${(n / 1000).toFixed(n % 1000 ? 1 : 0)} L`;
  return `${n.toLocaleString("en-PH")} ${unit}`;
}

/** Stock level bar: track = par level, tick = reorder point. */
function LevelBar({ s }: { s: StockItem }) {
  const pct = Math.min(100, (s.onHand / s.par) * 100);
  const tick = (s.reorderAt / s.par) * 100;
  const { status } = level(s);
  const color = status === "danger" ? "var(--color-danger)" : status === "warning" ? "var(--color-warning)" : "var(--color-pandan-500)";
  return (
    <div className="relative h-2 w-full rounded-full bg-mist" aria-hidden>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      <div className="absolute -top-1 h-4 w-0.5 rounded-full bg-ink/30" style={{ left: `${tick}%` }} />
    </div>
  );
}

const FILTERS = ["All", "Needs reorder", "Coffee", "Dairy", "Syrup", "Bakery", "Packaging"] as const;

export function InventoryScreen() {
  const [f, setF] = useState<(typeof FILTERS)[number]>("All");
  const low = STOCK.filter((s) => s.onHand <= s.reorderAt);
  const rows = useMemo(
    () => STOCK.filter((s) => f === "All" || (f === "Needs reorder" ? s.onHand <= s.reorderAt : s.category === f)),
    [f],
  );
  const value = STOCK.reduce((sum, s) => sum + s.onHand * s.unitCost, 0);
  const usedValue = STOCK.reduce((sum, s) => sum + s.usedToday * s.unitCost, 0);

  return (
    <AppShell
      title="Inventory"
      actions={
        <>
          <Button variant="ghost" className="hidden sm:inline-flex">
            <SlidersHorizontal className="size-4" /> Adjust / waste
          </Button>
          <Button>
            <PackagePlus className="size-4" /> <span className="hidden sm:inline">Stock in</span>
          </Button>
        </>
      }
    >
      <div className="space-y-6 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Stock value on hand" value={pesoCompact(value)} />
          <StatCard label="Used today (cost)" value={pesoCompact(usedValue)} delta={0.08} compareLabel="vs avg Mon" invert />
          <StatCard label="Needs reorder" value={`${low.length} items`} />
          <StatCard label="Last count" value="Dec 13" />
        </div>

        <div className="rounded-2xl border border-line bg-white">
          <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line p-3 sm:p-4">
            {FILTERS.map((x) => (
              <Chip key={x} active={f === x} onClick={() => setF(x)} count={x === "Needs reorder" ? low.length : undefined}>
                {x}
              </Chip>
            ))}
          </div>

          {/* Wide: table scrolls inside its own container */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-[14px]">
              <thead>
                <tr className="border-b border-line text-[12px] text-muted">
                  <th className="px-5 py-3 font-medium">Item</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="w-[22%] px-3 py-3 font-medium">Level</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right font-medium">On hand</th>
                  <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Used today</th>
                  <th className="px-5 py-3 text-right font-medium">Unit cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => {
                  const l = level(s);
                  return (
                    <tr key={s.id} className="transition hover:bg-mist/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-[12px] text-subtle">{s.category}</p>
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusBadge status={l.status}>{l.label}</StatusBadge>
                      </td>
                      <td className="px-3 py-3.5">
                        <LevelBar s={s} />
                        <p className="tnum mt-1.5 text-[11px] text-subtle">Reorder at {qty(s.reorderAt, s.unit)}</p>
                      </td>
                      <td className="tnum whitespace-nowrap px-3 py-3.5 text-right font-semibold">{qty(s.onHand, s.unit)}</td>
                      <td className="tnum whitespace-nowrap px-3 py-3.5 text-right text-muted">{qty(s.usedToday, s.unit)}</td>
                      <td className="tnum whitespace-nowrap px-5 py-3.5 text-right text-muted">
                        {s.unit === "pcs" ? peso(s.unitCost) : `${peso(s.unitCost * (s.unit === "g" ? 1000 : 1000), { decimals: false })}/${s.unit === "g" ? "kg" : "L"}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Narrow: cards */}
          <ul className="divide-y divide-line md:hidden">
            {rows.map((s) => {
              const l = level(s);
              return (
                <li key={s.id} className="space-y-2 px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold leading-tight">{s.name}</p>
                      <p className="text-[12px] text-subtle">{s.category}</p>
                    </div>
                    <StatusBadge status={l.status}>{l.label}</StatusBadge>
                  </div>
                  <LevelBar s={s} />
                  <p className="tnum flex justify-between text-[13px]">
                    <span className="font-semibold">{qty(s.onHand, s.unit)} left</span>
                    <span className="text-muted">used {qty(s.usedToday, s.unit)} today</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-[13px] text-muted">
          Stock is deducted automatically from recipes on every sale. Example: 1 Spanish Latte (Regular) = 18 g espresso + 180 ml fresh milk + 30 ml condensed milk + 1 cup.
        </p>
      </div>
    </AppShell>
  );
}
