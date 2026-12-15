import type { CartLine, DiscountKind, PaymentMethod } from "@/types/pos";
import { computeTotals, lineTotal, peso } from "@/lib/money";

/**
 * On-screen preview of the 58mm thermal receipt (32 chars/line).
 * Mirrors what lib/escpos.ts prints. Non-accredited mode shows the required disclaimer.
 */
export function ReceiptPreview({
  shop,
  lines,
  discount,
  method,
  tendered,
  invoiceNo,
  cashier,
  when,
}: {
  shop: { name: string; city: string };
  lines: CartLine[];
  discount: DiscountKind;
  method: PaymentMethod;
  tendered: number;
  invoiceNo: string;
  cashier: string;
  when: string;
}) {
  const t = computeTotals(lines, discount);
  const Row = ({ l, r, b }: { l: string; r: string; b?: boolean }) => (
    <div className={`flex justify-between gap-3 ${b ? "font-bold" : ""}`}>
      <span className="min-w-0">{l}</span>
      <span className="tnum shrink-0">{r}</span>
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-[300px] bg-white px-4 py-5 font-mono text-[11.5px] leading-[1.55] text-ink shadow-[0_20px_40px_-24px_rgba(14,17,22,0.45)] [mask-image:linear-gradient(#000_96%,transparent)]">
      <div className="text-center">
        <p className="text-[13px] font-bold uppercase">{shop.name}</p>
        <p>{shop.city}</p>
        <p>NON-VAT REG TIN 000-000-000-00000</p>
        <p className="mt-1">INV {invoiceNo}</p>
        <p>
          {when} · Cashier {cashier}
        </p>
      </div>
      <hr className="my-2 border-dashed border-subtle" />
      {lines.map((l) => (
        <div key={l.key}>
          <Row l={`${l.qty} ${l.item.name}`} r={(lineTotal(l) / 100).toFixed(2)} />
          {l.choices.length > 0 && <p className="pl-3 text-muted">{l.choices.map((c) => c.label).join(", ")}</p>}
        </div>
      ))}
      <hr className="my-2 border-dashed border-subtle" />
      <Row l="Subtotal" r={(t.subtotal / 100).toFixed(2)} />
      {t.discount > 0 && (
        <Row l={discount === "sc" ? "Senior 20%" : discount === "pwd" ? "PWD 20%" : "Promo"} r={`-${(t.discount / 100).toFixed(2)}`} />
      )}
      <Row l="TOTAL" r={peso(t.total)} b />
      <Row l={method === "cash" ? "Cash" : method === "gcash" ? "GCash" : "Maya"} r={(tendered / 100).toFixed(2)} />
      {method === "cash" && <Row l="Sukli" r={((tendered - t.total) / 100).toFixed(2)} />}
      {discount === "sc" || discount === "pwd" ? (
        <p className="mt-2">ID No: ____________ Sig: _______</p>
      ) : null}
      <hr className="my-2 border-dashed border-subtle" />
      <p className="text-center text-[10px] uppercase leading-snug">This document is not valid for claim of input tax.</p>
      <p className="mt-2 text-center">Salamat po! · powered by sinop.</p>
    </div>
  );
}
