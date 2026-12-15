// Turns what the register sends into a priced order, using ONLY the server's own menu.
// Pure (no database, no cookies) so it can be tested on its own.
// The browser's prices, names and totals are never trusted: it only says WHICH items, HOW MANY, and which choices.
import type { DiscountKind, OrderType, PaymentMethod, PlaceOrderInput } from "../types/pos";
import { totalsFor , type VoucherDef } from "../lib/money";
import type { MenuData } from "./menu";
import { UserError } from "./validate";

const ORDER_TYPES: OrderType[] = ["dine-in", "takeout", "delivery"];
const METHODS: PaymentMethod[] = ["cash", "gcash", "maya"];
const DISCOUNTS: DiscountKind[] = ["none", "sc", "pwd", "promo10", "voucher"];
const MAX_LINES = 60;
const MAX_QTY = 99;
export const MAX_TENDER = 10_000_000; // ₱100,000 in centavos

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Checks the SHAPE of the untrusted input. Throws a UserError that is safe to show. */
export function parseOrderInput(raw: unknown): PlaceOrderInput {
  const bad = () => new UserError("That order couldn't be read. Refresh the register and try again.");
  if (!isObj(raw)) throw bad();
  const clientId = text(raw.clientId, 64);
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(clientId)) throw bad();
  const orderType = raw.orderType as OrderType;
  if (!ORDER_TYPES.includes(orderType)) throw bad();

  if (!Array.isArray(raw.lines) || raw.lines.length === 0 || raw.lines.length > MAX_LINES) throw new UserError("Add at least one item.");
  const lines = raw.lines.map((l) => {
    if (!isObj(l)) throw bad();
    const itemId = text(l.itemId, 24);
    const qty = l.qty;
    if (!/^[a-f0-9]{24}$/i.test(itemId) || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw bad();
    const ids = Array.isArray(l.choiceIds) ? l.choiceIds : [];
    if (ids.length > 30 || ids.some((c) => typeof c !== "string" || !/^[a-f0-9]{24}$/i.test(c))) throw bad();
    return { itemId, qty, choiceIds: ids as string[] };
  });

  const d = isObj(raw.discount) ? raw.discount : {};
  const kind = (d.kind ?? "none") as DiscountKind;
  if (!DISCOUNTS.includes(kind)) throw bad();

  const p = isObj(raw.payment) ? raw.payment : {};
  const method = p.method as PaymentMethod;
  if (!METHODS.includes(method)) throw bad();
  const tendered = typeof p.tendered === "number" && Number.isInteger(p.tendered) ? p.tendered : 0;

  // An offline sale keeps the time it was really made. Anything in the future or older than 3 days is ignored.
  let soldAt: string | undefined;
  if (typeof raw.soldAt === "string") {
    const t = Date.parse(raw.soldAt);
    if (Number.isFinite(t) && t <= Date.now() + 5 * 60_000 && t >= Date.now() - 3 * 86_400_000) soldAt = new Date(t).toISOString();
  }

  return {
    clientId,
    soldAt,
    orderType,
    table: text(raw.table, 12),
    discount: { kind, idNo: text(d.idNo, 30), holder: text(d.holder, 60) },
    lines,
    payment: { method, tendered, ref: text(p.ref, 20) },
  };
}

export type PricedLine = {
  itemId: string;
  name: string;
  qty: number;
  basePrice: number;
  choices: { choiceId: string; label: string; price: number }[];
  unitPrice: number;
  total: number;
};

export type PricedOrder = {
  lines: PricedLine[];
  subtotal: number;
  discount: { kind: DiscountKind; amount: number; idNo: string; holder: string };
  total: number;
  payment: { method: PaymentMethod; tendered: number; change: number; ref: string };
};

/** Prices the order from the server's menu and checks every rule. Throws UserError with a cashier-friendly message. */
/** Prices just the lines (item + chosen options) from the server's menu. Shared by the register and online ordering. */
export function priceLines(inputLines: PlaceOrderInput["lines"], menu: MenuData): PricedLine[] {
  const items = new Map(menu.items.map((i) => [i.id, i]));
  const groups = new Map(menu.groups.map((g) => [g.id, g]));

  return inputLines.map((l) => {
    const item = items.get(l.itemId);
    if (!item) throw new UserError("An item in this order was removed from the menu. Remove it and try again.");
    if (!item.available) throw new UserError(`${item.name} is sold out.`);

    const allowed = item.optionGroupIds.map((id) => groups.get(id)).filter((g): g is NonNullable<typeof g> => !!g);
    const wanted = new Set(l.choiceIds);
    if (wanted.size !== l.choiceIds.length) throw new UserError(`Duplicate options on ${item.name}.`);

    const chosen: PricedLine["choices"] = [];
    for (const g of allowed) {
      const picked = g.choices.filter((c) => wanted.has(c.id));
      if (g.required && picked.length === 0) throw new UserError(`${item.name}: choose ${g.name}.`);
      if (g.type === "single" && picked.length > 1) throw new UserError(`${item.name}: only one ${g.name}.`);
      if (g.type === "multi" && g.max && picked.length > g.max) throw new UserError(`${item.name}: up to ${g.max} for ${g.name}.`);
      for (const c of picked) chosen.push({ choiceId: c.id, label: c.label, price: c.price });
    }
    // Any choice id that is not part of this item's groups is a tampered request.
    if (chosen.length !== wanted.size) throw new UserError(`${item.name}: an option is no longer available. Remove the item and add it again.`);

    const unitPrice = item.price + chosen.reduce((s, c) => s + c.price, 0);
    return { itemId: item.id, name: item.name, qty: l.qty, basePrice: item.price, choices: chosen, unitPrice, total: unitPrice * l.qty };
  });
}

/** Prices the order from the server's menu and checks every rule. Throws UserError with a cashier-friendly message. */
export function priceOrder(input: PlaceOrderInput, menu: MenuData, opts: { canPromo: boolean; voucher?: VoucherDef | null }): PricedOrder {
  const lines = priceLines(input.lines, menu);

  const kind = input.discount.kind;
  if (kind === "promo10" && !opts.canPromo) throw new UserError("Only a manager or the owner can give the promo discount.");
  let idNo = "";
  let holder = "";
  if (kind === "sc" || kind === "pwd") {
    idNo = input.discount.idNo;
    holder = input.discount.holder;
    if (idNo.length < 3) throw new UserError(`Enter the ${kind === "sc" ? "Senior Citizen" : "PWD"} ID number.`);
  }

  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  if (kind === "voucher") {
    if (!opts.voucher) throw new UserError("Vouchers need a connection. Take it off, or wait until you are online.");
    if (subtotal < opts.voucher.minSpend) throw new UserError(`This voucher needs a minimum spend of ₱${(opts.voucher.minSpend / 100).toFixed(2)}.`);
    idNo = opts.voucher.code;
  }
  const t = totalsFor(subtotal, kind, opts.voucher);

  const { method } = input.payment;
  let tendered = 0;
  let change = 0;
  let ref = "";
  if (method === "cash") {
    tendered = input.payment.tendered;
    if (tendered < 0 || tendered > MAX_TENDER) throw new UserError("That cash amount isn't valid.");
    if (tendered < t.total) throw new UserError("Cash received is less than the total.");
    change = tendered - t.total;
  } else {
    ref = input.payment.ref.replace(/\s/g, "");
    if (!/^\d{6,13}$/.test(ref)) throw new UserError("Enter the 6 to 13 digit reference number from the customer's screen.");
    tendered = t.total;
  }

  return {
    lines,
    subtotal,
    discount: { kind, amount: t.discount, idNo, holder },
    total: t.total,
    payment: { method, tendered, change, ref },
  };
}

/** 00000142 */
export function receiptNo(seq: number): string {
  return String(seq).padStart(8, "0");
}
