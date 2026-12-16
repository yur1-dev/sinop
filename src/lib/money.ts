import type { CartLine, Centavos, DiscountKind } from "@/types/pos";

const fmt = new Intl.NumberFormat("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 });

/** ₱1,250.00 */
export function peso(c: Centavos, opts: { decimals?: boolean } = {}) {
  const v = c / 100;
  return `₱${opts.decimals === false ? fmt0.format(v) : fmt.format(v)}`;
}

/** ₱18.4k — compact, for tight KPI tiles */
export function pesoCompact(c: Centavos) {
  const v = c / 100;
  if (v >= 1_000_000) return `₱${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 10_000) return `₱${(v / 1000).toFixed(1)}k`;
  return `₱${fmt0.format(v)}`;
}

export function lineUnitPrice(line: CartLine): Centavos {
  return line.item.price + line.choices.reduce((s, c) => s + c.price, 0);
}

export function lineTotal(line: CartLine): Centavos {
  return lineUnitPrice(line) * line.qty;
}

export type Totals = {
  subtotal: Centavos;
  discount: Centavos;
  vatExempt: Centavos;
  total: Centavos;
};

/**
 * Totals for a NON-VAT registered shop (Sinop's MVP target).
 * SC/PWD: 20% off. For VAT-registered shops the 12% VAT is also removed first
 * (RA 9994 / RA 10754) — handled when VAT mode ships.
 * Simplification for the demo: discount applies to the whole order.
 */
export function discountRate(kind: DiscountKind): number {
  return kind === "sc" || kind === "pwd" ? 0.2 : kind === "promo10" ? 0.1 : 0;
}

/** Single source of truth for the discount math. The server uses this too, so the screen and the receipt always agree. */
/** A voucher as the register and server both understand it. */
export type VoucherDef = { code: string; kind: "percent" | "amount"; value: number; minSpend: number };

/** Percent vouchers: value is a whole percent (10 = 10%). Amount vouchers: value is centavos. Never more than the order. */
export function voucherDiscount(subtotal: Centavos, v: VoucherDef): Centavos {
  if (subtotal <= 0 || subtotal < v.minSpend) return 0;
  const d = v.kind === "percent" ? Math.round((subtotal * v.value) / 100) : v.value;
  return Math.max(0, Math.min(subtotal, d));
}

export function totalsFor(subtotal: Centavos, discount: DiscountKind, voucher?: VoucherDef | null): Totals {
  const disc = discount === "voucher" ? (voucher ? voucherDiscount(subtotal, voucher) : 0) : Math.round(subtotal * discountRate(discount));
  return { subtotal, discount: disc, vatExempt: 0, total: subtotal - disc };
}

export function computeTotals(lines: CartLine[], discount: DiscountKind, voucher?: VoucherDef | null): Totals {
  return totalsFor(lines.reduce((s, l) => s + lineTotal(l), 0), discount, voucher);
}

/** Quick-tender suggestions: exact, then next ₱50/₱100/₱500/₱1000 bills above total. */
export function quickTenders(total: Centavos): Centavos[] {
  const bills = [5000, 10000, 50000, 100000];
  const set = new Set<number>([total]);
  for (const b of bills) set.add(Math.ceil(total / b) * b);
  return [...set].filter((v) => v >= total).sort((a, b) => a - b).slice(0, 4);
}
