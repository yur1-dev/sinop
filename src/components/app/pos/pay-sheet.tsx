"use client";

import { useState } from "react";
import { Banknote, CheckCircle2, ChefHat, Loader2, Printer, QrCode } from "lucide-react";
import type { DiscountKind, PaymentMethod, PlaceOrderResult, ReceiptData } from "@/types/pos";
import { peso, quickTenders } from "@/lib/money";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";
import { Banner } from "@/components/app/ui/feedback";
import { NumPad } from "@/components/app/ui/numpad";
import { OrderReceipt } from "./order-receipt";

export type PayInput = { method: PaymentMethod; tendered: number; ref: string; idNo: string; holder: string };

const field =
  "mt-2 block h-12 w-full rounded-xl border border-line px-4 text-[16px] focus:border-pandan-600 focus:outline-none focus:ring-4 focus:ring-pandan-50";

/** Real checkout: the server prices and numbers the order; this sheet only collects the payment. */
export function PaySheet({
  open,
  onClose,
  total,
  discount,
  orderNo,
  receipt,
  onSubmit,
  onPrint,
  onNewOrder,
}: {
  open: boolean;
  onClose: () => void;
  total: number;
  discount: DiscountKind;
  orderNo: string;
  receipt: ReceiptData | null;
  onSubmit: (p: PayInput) => Promise<PlaceOrderResult>;
  onPrint: (kind: "receipt" | "kitchen", data: ReceiptData) => void;
  onNewOrder: () => void;
}) {
  const done = !!receipt;
  return (
    <Sheet
      open={open}
      onClose={done ? onNewOrder : onClose}
      title={done ? "Paid!" : "Payment"}
      subtitle={
        done ? (
          <>{receipt.provisional ? `Saved offline · ${receipt.receiptNo}` : `Receipt ${receipt.receiptNo}`}</>
        ) : (
          <>
            Order {orderNo} · Total <b className="tnum text-ink">{peso(total)}</b>
          </>
        )
      }
      width="max-w-3xl"
    >
      {open &&
        (receipt ? (
          <Done receipt={receipt} onPrint={onPrint} onNewOrder={onNewOrder} />
        ) : (
          <Pay total={total} discount={discount} onSubmit={onSubmit} />
        ))}
    </Sheet>
  );
}

function Pay({ total, discount, onSubmit }: { total: number; discount: DiscountKind; onSubmit: (p: PayInput) => Promise<PlaceOrderResult> }) {
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [tendered, setTendered] = useState(0);
  const [ref, setRef] = useState("");
  const [idNo, setIdNo] = useState("");
  const [holder, setHolder] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const needsId = discount === "sc" || discount === "pwd";
  const idOk = !needsId || idNo.trim().length >= 3;
  const payOk = method === "cash" ? tendered >= total : /^\d{6,13}$/.test(ref.replace(/\s/g, ""));
  const canConfirm = idOk && payOk && !busy;
  const change = tendered - total;

  async function confirm() {
    if (!canConfirm) return;
    setBusy(true);
    setError("");
    try {
      // On success the parent swaps this sheet to the receipt, so there is nothing to reset here.
      const res = await onSubmit({ method, tendered: method === "cash" ? tendered : total, ref, idNo, holder });
      if (!res.ok) setError(res.error);
    } catch {
      setError("Couldn't reach the server. Check the connection, then tap Confirm again. You won't be charged twice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
      {needsId && (
        <div className="space-y-3 rounded-2xl border border-line bg-mist p-4 md:col-span-2">
          <p className="text-[14px] font-semibold">{discount === "sc" ? "Senior Citizen" : "PWD"} discount: ID required</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-[13px] font-semibold">
              ID number
              <input value={idNo} onChange={(e) => setIdNo(e.target.value.slice(0, 30))} className={field} autoComplete="off" />
            </label>
            <label className="block text-[13px] font-semibold">
              Name on ID (optional)
              <input value={holder} onChange={(e) => setHolder(e.target.value.slice(0, 60))} className={field} autoComplete="off" />
            </label>
          </div>
        </div>
      )}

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
              <p className="mt-2 text-[13px] text-muted">Let the customer scan your {method === "gcash" ? "GCash" : "Maya"} QR, then check the payment</p>
            </div>
          </div>
          <label className="block text-[14px] font-semibold">
            Reference no.
            <input
              inputMode="numeric"
              value={ref}
              onChange={(e) => setRef(e.target.value.slice(0, 20))}
              placeholder="Ref no. from the customer's screen"
              className="tnum mt-2 block h-14 w-full rounded-xl border border-line px-4 text-[18px] focus:border-pandan-600 focus:outline-none focus:ring-4 focus:ring-pandan-50"
            />
          </label>
        </div>
      )}

      <div className="space-y-3 md:col-span-2">
        {error && <Banner status="danger" title={error} />}
        <Button size="xl" className="w-full" disabled={!canConfirm} onClick={confirm} aria-busy={busy}>
          {busy ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden /> Saving…
            </>
          ) : !idOk ? (
            "Enter the ID number"
          ) : canConfirm ? (
            `Confirm ${peso(total)}`
          ) : method === "cash" ? (
            "Enter cash received"
          ) : (
            "Enter reference no."
          )}
        </Button>
      </div>
    </div>
  );
}

function Done({ receipt, onPrint, onNewOrder }: { receipt: ReceiptData; onPrint: (k: "receipt" | "kitchen", d: ReceiptData) => void; onNewOrder: () => void }) {
  const p = receipt.payment;
  return (
    <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[1fr_300px]">
      <div className="flex flex-col items-start">
        <CheckCircle2 className="size-12 text-pandan-600" aria-hidden />
        {p.method === "cash" ? (
          <p className="mt-4 text-[17px]">
            Change: <b className="tnum font-display text-[32px] tracking-[-0.03em]">{peso(p.change)}</b>
          </p>
        ) : (
          <p className="mt-4 text-[15px] text-muted">
            {p.method === "gcash" ? "GCash" : "Maya"} ref {p.ref} recorded.
          </p>
        )}
        <div className="mt-6 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
          <Button variant="ghost" size="lg" onClick={() => onPrint("receipt", receipt)}>
            <Printer className="size-5" /> Print receipt
          </Button>
          <Button variant="ghost" size="lg" onClick={() => onPrint("kitchen", receipt)}>
            <ChefHat className="size-5" /> Kitchen ticket
          </Button>
          <Button size="lg" className="sm:col-span-2" onClick={onNewOrder}>
            New order
          </Button>
        </div>
      </div>
      <OrderReceipt data={receipt} className="mx-auto max-w-[300px] shadow-[0_20px_40px_-24px_rgba(14,17,22,0.45)]" />
    </div>
  );
}
