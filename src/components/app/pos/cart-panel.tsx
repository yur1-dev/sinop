"use client";

import { ShoppingBag, Trash2 } from "lucide-react";
import type { CartLine, DiscountKind, OrderType } from "@/types/pos";
import { computeTotals, lineTotal, peso } from "@/lib/money";
import { Button } from "@/components/app/ui/button";
import { QtyStepper, Segmented } from "@/components/app/ui/controls";
import { EmptyState } from "@/components/app/ui/feedback";

export function CartPanel({
  lines,
  orderType,
  onOrderType,
  discount,
  onDiscount,
  table,
  onQty,
  onClear,
  onCharge,
  orderNo,
}: {
  lines: CartLine[];
  orderType: OrderType;
  onOrderType: (t: OrderType) => void;
  discount: DiscountKind;
  onDiscount: (d: DiscountKind) => void;
  table: string;
  onQty: (key: string, qty: number) => void;
  onClear: () => void;
  onCharge: () => void;
  orderNo: string;
}) {
  const totals = computeTotals(lines, discount);
  const count = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
        <div className="min-w-0">
          <p className="font-display text-[20px] font-semibold tracking-[-0.02em]">Order {orderNo}</p>
          <p className="text-[13px] text-muted">
            {orderType === "dine-in" ? `Table ${table}` : orderType === "takeout" ? "Takeout" : "Delivery"} · {count}{" "}
            {count === 1 ? "item" : "items"}
          </p>
        </div>
        {lines.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-muted transition hover:bg-mist hover:text-danger"
          >
            <Trash2 className="size-4" /> Clear
          </button>
        )}
      </div>

      <div className="px-5 pb-3">
        <Segmented<OrderType>
          label="Order type"
          value={orderType}
          onChange={onOrderType}
          options={[
            { value: "dine-in", label: "Dine-in" },
            { value: "takeout", label: "Takeout" },
            { value: "delivery", label: "Delivery" },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-y border-line px-5">
        {lines.length === 0 ? (
          <EmptyState icon={<ShoppingBag className="size-6" />} title="Wala pang order." body="Tap an item to start. Unang benta, tara!" />
        ) : (
          <ul className="divide-y divide-line">
            {lines.map((l) => (
              <li key={l.key} className="flex items-start gap-3 py-3.5">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold leading-tight">{l.item.name}</p>
                  {l.choices.length > 0 && (
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{l.choices.map((c) => c.label).join(" · ")}</p>
                  )}
                  <p className="tnum mt-1 text-[14px] font-semibold">{peso(lineTotal(l))}</p>
                </div>
                <QtyStepper value={l.qty} onChange={(q) => onQty(l.key, q)} label={l.item.name} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 px-5 pb-5 pt-4">
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {(
            [
              ["none", "No discount"],
              ["sc", "Senior 20%"],
              ["pwd", "PWD 20%"],
              ["promo10", "Promo 10%"],
            ] as [DiscountKind, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={discount === k}
              onClick={() => onDiscount(k)}
              className={`h-9 shrink-0 rounded-full border px-3 text-[13px] font-semibold transition ${
                discount === k ? "border-ink bg-ink text-white" : "border-line text-ink-2 hover:border-ink/20"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <dl className="space-y-1.5 text-[14px]">
          <div className="flex justify-between text-muted">
            <dt>Subtotal</dt>
            <dd className="tnum">{peso(totals.subtotal)}</dd>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-pandan-700">
              <dt>Discount</dt>
              <dd className="tnum">−{peso(totals.discount)}</dd>
            </div>
          )}
          <div className="flex items-baseline justify-between pt-1">
            <dt className="text-[16px] font-semibold">Total</dt>
            <dd className="tnum font-display text-[28px] font-semibold tracking-[-0.03em]">{peso(totals.total)}</dd>
          </div>
        </dl>
        <Button size="xl" className="w-full" disabled={lines.length === 0} onClick={onCharge}>
          Charge <span className="tnum">{peso(totals.total)}</span>
        </Button>
      </div>
    </div>
  );
}
