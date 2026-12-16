"use client";

import { ShoppingBag, Trash2 } from "lucide-react";
import type { CartLine, DiscountKind, OrderType } from "@/types/pos";
import { useState } from "react";
import { computeTotals, lineTotal, peso, type VoucherDef } from "@/lib/money";
import { checkVoucher } from "@/server/actions/register";
import { Button } from "@/components/app/ui/button";
import { QtyStepper, Segmented } from "@/components/app/ui/controls";
import { EmptyState } from "@/components/app/ui/feedback";
import { useT } from "@/components/app/lang-provider";

export function CartPanel({
  lines,
  orderType,
  onOrderType,
  discount,
  onDiscount,
  table,
  onTable,
  onQty,
  onClear,
  onCharge,
  orderNo,
  discounts,
  voucher = null,
  onVoucher,
}: {
  lines: CartLine[];
  orderType: OrderType;
  onOrderType: (t: OrderType) => void;
  discount: DiscountKind;
  onDiscount: (d: DiscountKind) => void;
  table: string;
  /** When given, the cashier can type the table number. */
  onTable?: (t: string) => void;
  onQty: (key: string, qty: number) => void;
  onClear: () => void;
  onCharge: () => void;
  orderNo: string;
  /** Which discount buttons to show. Defaults to all (demo). */
  discounts?: DiscountKind[];
  /** The voucher the cashier entered (already checked by the server). */
  voucher?: VoucherDef | null;
  onVoucher?: (v: VoucherDef | null) => void;
}) {
  const t = useT();
  const [code, setCode] = useState("");
  const [vErr, setVErr] = useState("");
  const [vBusy, setVBusy] = useState(false);
  const sub = computeTotals(lines, "none").total;
  const voucherOn = discount === "voucher" && !!voucher && sub >= voucher.minSpend;
  const totals = computeTotals(lines, voucherOn ? "voucher" : discount === "voucher" ? "none" : discount, voucher);
  async function apply() {
    if (!code.trim() || vBusy) return;
    setVBusy(true);
    setVErr("");
    try {
      const r = await checkVoucher(code);
      if (r.ok) { onVoucher?.(r.voucher); setCode(""); } else setVErr(r.error);
    } catch {
      setVErr("Couldn't check the code. Are you online?");
    } finally {
      setVBusy(false);
    }
  }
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

      {orderType === "dine-in" && onTable && (
        <label className="flex items-center gap-3 px-5 pb-3 text-[14px] font-semibold">
          Table
          <input
            value={table}
            onChange={(e) => onTable(e.target.value.slice(0, 12))}
            inputMode="text"
            maxLength={12}
            placeholder="No."
            className="h-11 w-24 rounded-xl border border-line px-3 text-[16px] focus:border-pandan-600 focus:outline-none focus:ring-4 focus:ring-pandan-50"
          />
        </label>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto border-y border-line px-5">
        {lines.length === 0 ? (
          <EmptyState icon={<ShoppingBag className="size-6" />} title={t("cart.empty.title")} body={t("cart.empty.body")} />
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
              ["voucher", "Voucher"],
            ] as [DiscountKind, string][]
          )
            .filter(([k]) => (k === "voucher" ? !!discounts?.includes(k) : !discounts || discounts.includes(k)))
            .map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={discount === k}
              onClick={() => { onDiscount(k); if (k !== "voucher") { setVErr(""); } }}
              className={`h-9 shrink-0 rounded-full border px-3 text-[13px] font-semibold transition ${
                discount === k ? "border-ink bg-ink text-on-ink" : "border-line text-ink-2 hover:border-ink/20"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {discount === "voucher" && (
          <div className="space-y-2">
            {voucher ? (
              <p className="flex items-center justify-between gap-3 rounded-xl bg-pandan-50 px-3 py-2 text-[13px] font-medium text-pandan-700">
                <span className="min-w-0 truncate">{voucher.code} · {voucher.kind === "percent" ? `${voucher.value}% off` : `${peso(voucher.value)} off`}{voucher.minSpend > sub ? ` · needs ${peso(voucher.minSpend)}` : ""}</span>
                <button type="button" onClick={() => onVoucher?.(null)} className="shrink-0 font-semibold underline">Change</button>
              </p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); apply(); }} className="flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Voucher code" aria-label="Voucher code" autoCapitalize="characters" autoComplete="off" maxLength={20} className="h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-[16px] uppercase outline-none focus:border-pandan-600" />
                <Button type="submit" size="sm" disabled={vBusy || !code.trim()}>Apply</Button>
              </form>
            )}
            {vErr && <p className="text-[13px] font-medium text-danger" role="alert">{vErr}</p>}
          </div>
        )}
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
