// Receipt and kitchen-ticket bytes for thermal printers (ESC/POS). Pure: no browser or native code, so it can be tested.
// Same content as the on-screen receipt (order-receipt.tsx). Plain ASCII only: cheap printers have no peso sign,
// so amounts print as "PHP 90.00" and accents/symbols are simplified.
import type { ReceiptData } from "@/types/pos";

export type PaperWidth = 58 | 80;
/** Characters per line in the printer's normal font. */
export const COLS: Record<PaperWidth, number> = { 58: 32, 80: 48 };

const METHOD = { cash: "Cash", gcash: "GCash", maya: "Maya" } as const;
const TYPE = { "dine-in": "Dine-in", takeout: "Takeout", delivery: "Delivery" } as const;
const DISCOUNT = { none: "", sc: "Senior Citizen 20%", pwd: "PWD 20%", promo10: "Promo 10%", voucher: "Voucher" } as const;

const money = (c: number) => (c / 100).toFixed(2);

/** Printer-safe text: strip accents, swap common symbols, drop anything outside printable ASCII. */
export function ascii(s: string): string {
  return s
    .replace(/[·•]/g, "-")
    .replace(/[×]/g, "x")
    .replace(/[—–]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/₱/g, "PHP ")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7e]/g, "?");
}

/** Breaks text into lines of at most `width` characters, on spaces where possible. */
export function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  for (const para of ascii(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (w.length > width) {
        if (line) { out.push(line); line = ""; }
        out.push(w.slice(0, width));
        w = w.slice(width);
      }
      if (!line) line = w;
      else if (line.length + 1 + w.length <= width) line += ` ${w}`;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}

/** Left text and right text on one line. If they don't fit, the left part wraps and the right stays on the last line. */
export function row(left: string, right: string, width: number): string[] {
  const l = ascii(left);
  const r = ascii(right);
  if (l.length + 1 + r.length <= width) return [l + " ".repeat(width - l.length - r.length) + r];
  const lines = wrap(l, Math.max(8, width - r.length - 1));
  const last = lines.pop() ?? "";
  const pad = width - last.length - r.length;
  return [...lines, pad >= 1 ? last + " ".repeat(pad) + r : last, ...(pad >= 1 ? [] : [" ".repeat(Math.max(0, width - r.length)) + r])];
}

type Align = "left" | "center" | "right";
class Doc {
  private bytes: number[] = [];
  constructor(readonly width: number) { this.raw(0x1b, 0x40); } // ESC @: reset
  raw(...b: number[]) { this.bytes.push(...b); return this; }
  align(a: Align) { return this.raw(0x1b, 0x61, a === "left" ? 0 : a === "center" ? 1 : 2); }
  bold(on: boolean) { return this.raw(0x1b, 0x45, on ? 1 : 0); }
  big(on: boolean) { return this.raw(0x1d, 0x21, on ? 0x11 : 0x00); } // double width + height
  text(s: string) { for (const ch of ascii(s)) this.bytes.push(ch.charCodeAt(0)); return this; }
  line(s = "") { return this.text(s).raw(0x0a); }
  lines(ls: string[]) { for (const l of ls) this.line(l); return this; }
  rule() { return this.line("-".repeat(this.width)); }
  feedCut() { return this.raw(0x0a, 0x0a, 0x0a).raw(0x1d, 0x56, 0x42, 0x00); } // feed, then partial cut
  done(): Uint8Array { return Uint8Array.from(this.bytes); }
}

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function receiptBytes(data: ReceiptData, paper: PaperWidth = 58): Uint8Array {
  const w = COLS[paper];
  const d = new Doc(w);
  const disc = data.discount;
  const pay = data.payment;

  d.align("center").bold(true).lines(wrap(data.business.name.toUpperCase(), w)).bold(false);
  if (data.branch) d.lines(wrap(data.branch, w));
  if (data.business.address) d.lines(wrap(data.business.address, w));
  if (data.business.phone) d.line(data.business.phone);
  d.lines(wrap(`${data.business.vatRegistered ? "VAT REG" : "NON-VAT REG"} TIN ${data.business.tin || "-"}`, w));
  d.bold(true).line(data.provisional ? "TEMPORARY SLIP" : "SALES RECEIPT").bold(false);
  d.line(`No. ${data.receiptNo}`);
  if (data.provisional) d.lines(wrap("Official receipt no. is issued when this syncs.", w));
  d.line(when(data.when));
  d.lines(wrap(`${TYPE[data.orderType]}${data.orderType === "dine-in" && data.table ? ` - Table ${data.table}` : ""} - ${data.register}`, w));
  d.line(`Cashier: ${data.cashier}`);

  d.align("left").rule();
  for (const l of data.lines) {
    d.lines(row(`${l.qty} ${l.name}`, money(l.total), w));
    if (l.choices.length) d.lines(wrap(l.choices.join(", "), w - 3).map((x) => `   ${x}`));
  }
  d.rule();
  d.lines(row("Subtotal", money(data.subtotal), w));
  if (disc.amount > 0) d.lines(row(DISCOUNT[disc.kind] || "Discount", `-${money(disc.amount)}`, w));
  d.bold(true).lines(row("TOTAL", `PHP ${money(data.total)}`, w)).bold(false);
  d.lines(row(METHOD[pay.method], money(pay.tendered), w));
  if (pay.method === "cash") d.lines(row("Change", money(pay.change), w));
  else d.line(`Ref ${pay.ref}`);
  if (disc.kind === "sc" || disc.kind === "pwd") {
    d.line();
    d.line(`${disc.kind === "sc" ? "SC" : "PWD"} ID: ${disc.idNo}`);
    if (disc.holder) d.lines(wrap(`Name: ${disc.holder}`, w));
    d.line("Signature: ________________");
  }
  d.rule().align("center");
  d.lines(wrap("THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX.", w));
  d.line().line("Salamat po! - powered by Sinop");
  return d.feedCut().done();
}

export function kitchenBytes(data: ReceiptData, paper: PaperWidth = 58): Uint8Array {
  const w = COLS[paper];
  const d = new Doc(w);
  d.align("center").big(true).line(`#${data.receiptNo.replace(/^0+(?=\d)/, "")}`).big(false);
  d.bold(true).lines(wrap(`${TYPE[data.orderType].toUpperCase()}${data.orderType === "dine-in" && data.table ? ` - TABLE ${data.table}` : ""}`, w)).bold(false);
  d.line(when(data.when));
  d.align("left").rule();
  for (const l of data.lines) {
    d.bold(true).lines(wrap(`${l.qty} x ${l.name}`, w)).bold(false);
    if (l.choices.length) d.lines(wrap(l.choices.join(", "), w - 4).map((x) => `    ${x}`));
  }
  d.rule().align("center").line(data.cashier);
  return d.feedCut().done();
}

export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
