"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { moveCash, shiftSales, voidSale, type ShiftMove, type ShiftSale } from "@/server/actions/sales";
import { Banner } from "@/components/app/ui/feedback";
import { Button } from "@/components/app/ui/button";
import { inputClass } from "@/components/app/ui/form";
import { Sheet } from "@/components/app/ui/sheet";
import { peso } from "@/lib/money";

const METHOD: Record<string, string> = { cash: "Cash", gcash: "GCash", maya: "Maya" };
const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function PinField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-[14px] font-medium">
      Manager or owner PIN
      <input type="password" inputMode="numeric" value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))} required autoComplete="off" className={`${inputClass} tnum tracking-[0.4em]`} />
    </label>
  );
}

/** This shift's sales and drawer cash: void a wrong sale, record money in or out. */
export function SalesButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sales, setSales] = useState<ShiftSale[] | null>(null);
  const [needsPin, setNeedsPin] = useState(true);
  const [picked, setPicked] = useState<ShiftSale | null>(null);
  const [moves, setMoves] = useState<ShiftMove[]>([]);
  const [cash, setCash] = useState<"in" | "out" | null>(null);
  const [amount, setAmount] = useState("");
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
      setMoves(res.moves);
      setNeedsPin(res.needsPin);
    } catch {
      setError("Couldn't load the sales. Check your connection.");
    }
  }
  const show = () => {
    setOpen(true);
    setPicked(null);
    setCash(null);
    setSales(null);
    load();
  };
  const pick = (s: ShiftSale) => {
    setPicked(s);
    setReason("");
    setPin("");
    setError("");
  };

  const startCash = (type: "in" | "out") => {
    setCash(type);
    setAmount("");
    setReason("");
    setPin("");
    setError("");
  };

  async function saveCash(e: React.FormEvent) {
    e.preventDefault();
    if (!cash || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await moveCash(cash, amount, reason, pin);
      if (!res.ok) return setError(res.error);
      setCash(null);
      await load();
    } catch {
      setError("Couldn't save it. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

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
      <Button variant="ghost" size="md" onClick={show} className="min-h-11" aria-label="This shift: sales and cash">
        <ReceiptText className="size-4" aria-hidden /> <span className="hidden sm:inline">Shift</span>
      </Button>
      {/* Portal: the register header has a backdrop blur, which would trap a fixed sheet inside it. */}
      {open &&
        createPortal(
      <Sheet open={open} onClose={() => setOpen(false)} title={picked ? `Void receipt ${picked.receiptNo}` : cash ? (cash === "in" ? "Cash in" : "Cash out") : "This shift"} width="max-w-md">
        {cash ? (
          <form onSubmit={saveCash} className="space-y-4">
            <p className="text-[14px] text-muted">{cash === "in" ? "Money you're adding to the drawer, like extra change." : "Money leaving the drawer, like buying ice or paying a supplier."}</p>
            <label className="block text-[14px] font-medium">
              Amount (₱)
              <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 10))} inputMode="decimal" required autoFocus placeholder="0.00" className={`${inputClass} tnum text-[22px]`} />
            </label>
            <label className="block text-[14px] font-medium">
              What is it for?
              <input value={reason} onChange={(e) => setReason(e.target.value)} required minLength={3} maxLength={120} className={inputClass} />
            </label>
            {cash === "out" && needsPin && <PinField value={pin} onChange={setPin} />}
            {error && <Banner status="danger" title={error} />}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" size="lg" onClick={() => setCash(null)}>Back</Button>
              <Button type="submit" size="lg" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
            </div>
          </form>
        ) : picked ? (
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
            {needsPin && <PinField value={pin} onChange={setPin} />}
            {error && <Banner status="danger" title={error} />}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="ghost" size="lg" onClick={() => setPicked(null)}>Back</Button>
              <Button type="submit" size="lg" disabled={busy}>{busy ? "Voiding…" : "Void sale"}</Button>
            </div>
          </form>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Button variant="ghost" size="lg" onClick={() => startCash("in")}>Cash in</Button>
              <Button variant="ghost" size="lg" onClick={() => startCash("out")}>Cash out</Button>
            </div>
            {moves.length > 0 && (
              <ul className="mb-3 space-y-1 text-[14px]">
                {moves.map((m, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate text-muted">{m.reason} · {m.by} · {time(m.when)}</span>
                    <span className="tnum shrink-0 font-semibold">{m.type === "in" ? "+" : "−"}{peso(m.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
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
