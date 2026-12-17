"use client";

import { useState } from "react";
import { Banknote, CheckCircle2, Printer, QrCode } from "lucide-react";
import type { CartLine, DiscountKind, PaymentMethod } from "@/types/pos";
import { computeTotals, peso, quickTenders } from "@/lib/money";
import { DEMO_SHOP } from "@/lib/demo-data";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";
import { NumPad } from "@/components/app/ui/numpad";
import { ReceiptPreview } from "./receipt";

type Step = "pay" | "done";

export function CheckoutSheet({
  open,
  onClose,
  onComplete,
  lines,
  discount,
  orderNo,
}: {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
  lines: CartLine[];
  discount: DiscountKind;
  orderNo: string;
}) {
  const total = computeTotals(lines, discount).total;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Payment"
      subtitle={
        <>
          Order {orderNo} · Total <b className="tnum text-ink">{peso(total)}</b>
        </>
      }
      width="max-w-3xl"
    >
      {open && <CheckoutBody key={orderNo} total={total} lines={lines} discount={discount} orderNo={orderNo} onComplete={onComplete} />}
    </Sheet>
  );
}

function CheckoutBody({
  total,
  lines,
  discount,
  orderNo,
  onComplete,
}: {
  total: number;
  lines: CartLine[];
  discount: DiscountKind;
  orderNo: string;
  onComplete: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [tendered, setTendered] = useState(0);
  const [ref, setRef] = useState("");
  const [step, setStep] = useState<Step>("pay");

  const cashOk = method === "cash" && tendered >= total;
  const qrOk = method !== "cash" && /^\d{6,13}$/.test(ref.replace(/\s/g, ""));
  const canConfirm = cashOk || qrOk;
  const change = tendered - total;

  if (step === "done") {
    return (
      <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_300px]">
        <div className="flex flex-col items-start">
          <CheckCircle2 className="size-12 text-pandan-600" />
          <p className="mt-4 font-display text-[28px] font-semibold tracking-[-0.03em]">Paid!</p>
          {method === "cash" ? (
            <p className="mt-2 text-[17px]">
              Change: <b className="tnum font-display text-[32px] tracking-[-0.03em]">{peso(change)}</b>
            </p>
          ) : (
            <p className="mt-2 text-[15px] text-muted">
              {method === "gcash" ? "GCash" : "Maya"} ref {ref} recorded.
            </p>
          )}
          <div className="mt-6 flex w-full flex-col gap-2 sm:flex-row">
            <Button variant="ghost" size="lg" className="flex-1">
              <Printer className="size-5" /> Print again
            </Button>
            <Button size="lg" className="flex-1" onClick={onComplete}>
              New order
            </Button>
          </div>
        </div>
        <ReceiptPreview
          shop={DEMO_SHOP}
          lines={lines}
          discount={discount}
          method={method}
          tendered={method === "cash" ? tendered : total}
          invoiceNo={`000${orderNo.replace("#", "")}`}
          cashier={DEMO_SHOP.cashier}
          when="Dec 15, 2026 2:48 PM"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div className="space-y-3">
        <p className="text-[14px] font-semibold">Payment method</p>
        {(
          [
            ["cash", "Cash", Banknote],
            ["gcash", "GCash", QrCode],
            ["maya", "Maya", QrCode],
          ] as const
        ).map(([m, label, Icon]) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={method === m}
            onClick={() => setMethod(m)}
            className={`flex h-16 w-full items-center gap-3 rounded-2xl border px-4 text-left text-[16px] font-semibold transition ${
              method === m ? "border-pandan-600 bg-pandan-50 ring-2 ring-pandan-600/15" : "border-line hover:border-ink/20"
            }`}
          >
            <Icon className={`size-6 ${method === m ? "text-pandan-600" : "text-subtle"}`} />
            {label}
          </button>
        ))}
        <p className="pt-2 text-[13px] text-subtle">Split payment (cash + GCash) is in the full app.</p>
      </div>

      {method === "cash" ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-mist px-4 py-3">
            <p className="text-[13px] text-muted">Cash received</p>
            <p className="tnum font-display text-[36px] font-semibold leading-tight tracking-[-0.03em]" aria-live="polite">
              {peso(tendered)}
            </p>
            <p className={`tnum text-[14px] font-semibold ${tendered >= total ? "text-pandan-700" : "text-subtle"}`}>
              {tendered >= total ? `Change ${peso(change)}` : `Still to pay ${peso(total - tendered)}`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {quickTenders(total).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setTendered(v)}
                className={`tnum h-12 rounded-xl border text-[15px] font-semibold transition ${
                  tendered === v ? "border-ink bg-ink text-on-ink" : "border-line hover:border-ink/20"
                }`}
              >
                {v === total ? "Exact" : peso(v, { decimals: false })}
              </button>
            ))}
          </div>
          <NumPad value={tendered} onChange={setTendered} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex aspect-square max-h-56 w-full items-center justify-center rounded-2xl border border-dashed border-line bg-mist">
            <div className="text-center">
              <QrCode className="mx-auto size-16 text-ink" />
              <p className="mt-2 text-[13px] text-muted">Show your {method === "gcash" ? "GCash" : "Maya"} QR</p>
            </div>
          </div>
          <label className="block text-[14px] font-semibold">
            Reference no.
            <input
              inputMode="numeric"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
              placeholder="13-digit ref from customer's screen"
              className="tnum mt-2 block h-14 w-full rounded-xl border border-line px-4 text-[18px] focus:border-pandan-600 focus:outline-none focus:ring-4 focus:ring-pandan-50"
            />
          </label>
          <p className="text-[13px] text-subtle">Auto-confirm with QR Ph is coming next.</p>
        </div>
      )}

      <div className="md:col-span-2">
        <Button size="xl" className="w-full" disabled={!canConfirm} onClick={() => setStep("done")}>
          {canConfirm ? `Confirm ${peso(total)}` : method === "cash" ? "Enter cash received" : "Enter reference no."}
        </Button>
      </div>
    </div>
  );
}
