import type { ReceiptData } from "@/types/pos";
import { peso } from "@/lib/money";

const METHOD = { cash: "Cash", gcash: "GCash", maya: "Maya" } as const;
const TYPE = { "dine-in": "Dine-in", takeout: "Takeout", delivery: "Delivery" } as const;
const DISCOUNT = { none: "", sc: "Senior Citizen 20%", pwd: "PWD 20%", promo10: "Promo 10%", voucher: "Voucher" } as const;

export function whenText(iso: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

const money = (c: number) => (c / 100).toFixed(2);

function Row({ l, r, b }: { l: string; r: string; b?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${b ? "font-bold" : ""}`}>
      <span className="min-w-0 break-words">{l}</span>
      <span className="tnum shrink-0">{r}</span>
    </div>
  );
}

/**
 * The sales receipt, from the saved order. Used on screen after payment and for printing (58mm).
 * Sinop is not BIR-accredited yet, so it says so and never calls itself an "official receipt".
 */
export function OrderReceipt({ data, className = "" }: { data: ReceiptData; className?: string }) {
  const d = data.discount;
  const p = data.payment;
  return (
    <div className={`w-full bg-white px-4 py-5 font-mono text-[11.5px] leading-[1.55] text-ink ${className}`}>
      <div className="text-center">
        <p className="text-[13px] font-bold uppercase">{data.business.name}</p>
        {data.branch && <p>{data.branch}</p>}
        {data.business.address && <p>{data.business.address}</p>}
        {data.business.phone && <p>{data.business.phone}</p>}
        <p>
          {data.business.vatRegistered ? "VAT REG" : "NON-VAT REG"} TIN {data.business.tin || "—"}
        </p>
        <p className="mt-1 font-bold">{data.provisional ? "TEMPORARY SLIP" : "SALES RECEIPT"}</p>
        <p>No. {data.receiptNo}</p>
        {data.provisional && <p>Official receipt no. is issued when this syncs.</p>}
        <p>{whenText(data.when)}</p>
        <p>
          {TYPE[data.orderType]}
          {data.orderType === "dine-in" && data.table ? ` · Table ${data.table}` : ""} · {data.register}
        </p>
        <p>Cashier: {data.cashier}</p>
      </div>
      <hr className="my-2 border-dashed border-subtle" />
      {data.lines.map((l, i) => (
        <div key={i}>
          <Row l={`${l.qty} ${l.name}`} r={money(l.total)} />
          {l.choices.length > 0 && <p className="pl-3 text-muted">{l.choices.join(", ")}</p>}
        </div>
      ))}
      <hr className="my-2 border-dashed border-subtle" />
      <Row l="Subtotal" r={money(data.subtotal)} />
      {d.amount > 0 && <Row l={DISCOUNT[d.kind] || "Discount"} r={`-${money(d.amount)}`} />}
      <Row l="TOTAL" r={peso(data.total)} b />
      <Row l={METHOD[p.method]} r={money(p.tendered)} />
      {p.method === "cash" ? <Row l="Change" r={money(p.change)} /> : <p>Ref {p.ref}</p>}
      {(d.kind === "sc" || d.kind === "pwd") && (
        <div className="mt-2">
          <p>
            {d.kind === "sc" ? "SC" : "PWD"} ID: {d.idNo}
          </p>
          {d.holder && <p>Name: {d.holder}</p>}
          <p>Signature: ______________</p>
        </div>
      )}
      <hr className="my-2 border-dashed border-subtle" />
      <p className="text-center text-[10px] uppercase leading-snug">This document is not valid for claim of input tax.</p>
      <p className="mt-2 text-center">Salamat po! · powered by Sinop</p>
    </div>
  );
}

/** Kitchen / bar slip: big, no prices. */
export function KitchenTicket({ data, className = "" }: { data: ReceiptData; className?: string }) {
  return (
    <div className={`w-full bg-white px-4 py-5 font-mono text-[14px] leading-[1.45] text-ink ${className}`}>
      <p className="text-center text-[22px] font-bold">#{data.receiptNo.replace(/^0+(?=\d)/, "")}</p>
      <p className="text-center font-bold uppercase">
        {TYPE[data.orderType]}
        {data.orderType === "dine-in" && data.table ? ` · Table ${data.table}` : ""}
      </p>
      <p className="text-center text-[12px]">{whenText(data.when)}</p>
      <hr className="my-2 border-dashed border-subtle" />
      {data.lines.map((l, i) => (
        <div key={i} className="mb-1.5">
          <p className="text-[16px] font-bold">
            {l.qty} × {l.name}
          </p>
          {l.choices.length > 0 && <p className="pl-5 text-[13px]">{l.choices.join(", ")}</p>}
        </div>
      ))}
      <hr className="my-2 border-dashed border-subtle" />
      <p className="text-center text-[12px]">{data.cashier}</p>
    </div>
  );
}
