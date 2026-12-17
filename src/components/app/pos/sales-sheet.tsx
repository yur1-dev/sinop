"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { shiftSales, voidSale, type ShiftSale } from "@/server/actions/sales";
import { Banner } from "@/components/app/ui/feedback";
import { Button } from "@/components/app/ui/button";
import { inputClass } from "@/components/app/ui/form";
import { Sheet } from "@/components/app/ui/sheet";
import { peso } from "@/lib/money";

const METHOD: Record<string, string> = { cash: "Cash", gcash: "GCash", maya: "Maya" };
const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** This shift's sales, with a way to void a wrong one. */
export function SalesButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sales, setSales] = useState<ShiftSale[] | null>(null);
  const [needsPin, setNeedsPin] = useState(true);
  const [picked, setPicked] = useState<ShiftSale | null>(null);
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const res = await shiftSales();
      if (!res.ok) return setError(res.error);
      setSales(res.sales);
      setNeedsPin(res.needsPin);
    } catch {
      setError("Couldn't load the sales. Check your connection.");
    }
  }
  const show = () => {
    setOpen(true);
    setPicked(null);
    setSales(null);
    load();
  };
  const pick = (s: ShiftSale) => {
    setPicked(s);
    setReason("");
    setPin("");
    setError("");
  };

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!picked || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await voidSale(picked.id, reason, pin);
      if (!res.ok) return setError(res.error);
      setPicked(null);
      await load();
      router.refresh();
    } catch {
      setError("Couldn't void it. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button variant="ghost" size="md" onClick={show} className="min-h-11" aria-label="Sales this shift">
        <ReceiptText className="size-4" aria-hidden /> <span className="hidden sm:inline">Sales</span>
      </Button>
      {/* Portal: the register header has a backdrop blur, which would trap a fixed sheet inside it. */}
      {open &&
        createPortal(
      <Sheet open={open} onClose={() => setOpen(false)} title={picked ? `Void receipt ${picked.receiptNo}` : "Sales this shift"} width="max-w-md">
        {picked ? (
          <form onSubmit={confirm} className="space-y-4">
            <div className="rounded-2xl bg-mist p-4">
              <p className="text-[14px]">{picked.items}</p>
              <p className="tnum mt-1 text-[20px] font-semibold">{peso(picked.total)}</p>
              <p className="mt-1 text-[13px] text-muted">
                {picked.method === "cash" ? "Give the cash back to the customer." : `Send the ${METHOD[picked.method]} payment back to the customer. Sinop doesn't refund it for you.`}
              </p>
            </div>
            <label className="block text-[14px] font-medium">
              Why are you voiding it?
              <input value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={120} autoFocus className={inputClass} />
            </label>
            {needsPin && (
              <label className="block text-[14px] font-medium">
                Manager or owner PIN
                <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} required autoComplete="off" className={`${inputClass} tnum tracking-[0.4em]`} />
              </label>
            )}
            {error && <Banner status="danger" title={error} />}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" size="lg" onClick={() => setPicked(null)}>Back</Button>
              <Button type="submit" size="lg" disabled={busy}>{busy ? "Voiding…" : "Void sale"}</Button>
            </div>
          </form>
        ) : (
          <>
            {error && <Banner status="danger" title={error} />}
            {!sales && !error && <p className="py-8 text-center text-[15px] text-muted">Loading…</p>}
            {sales?.length === 0 && <p className="py-8 text-center text-[15px] text-muted">No sales in this shift yet.</p>}
            <ul className="space-y-2">
              {sales?.map((s) => (
                <li key={s.id} className={`flex items-center gap-3 rounded-2xl bg-mist p-3 ${s.voided ? "opacity-60" : ""}`}>
                  <span className="min-w-0 flex-1">
                    <span className={`tnum block text-[16px] font-semibold ${s.voided ? "line-through" : ""}`}>{peso(s.total)}</span>
                    <span className="block truncate text-[13px] text-muted">{s.items}</span>
                    <span className="block text-[12px] text-subtle">
                      {time(s.when)} · {METHOD[s.method]} · {s.receiptNo}
                    </span>
                  </span>
                  {s.voided ? (
                    <span className="shrink-0 text-[13px] font-semibold text-muted">Voided</span>
                  ) : (
                    <Button variant="ghost" size="md" className="min-h-11 shrink-0" onClick={() => pick(s)}>Void</Button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Sheet>,
          document.body,
        )}
    </>
  );
}
