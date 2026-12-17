// Rules for online orders. Pure (no database) so they can be tested on their own.
// The customer's browser only says WHICH items, how many, and who/where. Prices, fees and totals are always the server's.
import { priceLines, type PricedLine } from "./pricing";
import type { MenuData } from "./menu";
import { UserError } from "./validate";
import type { OnlineStatus } from "./models";

export type OnlineSettings = { enabled: boolean; accepting: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; note: string };

export type OnlineInput = {
  slug: string;
  fulfilment: "pickup" | "delivery";
  customer: { name: string; phone: string; address: string; landmark: string; note: string };
  lines: { itemId: string; qty: number; choiceIds: string[] }[];
  payMethod: "cash" | "gcash" | "maya";
  /** Honeypot: real people never fill this in. */
  website: string;
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

/** 09171234567, +639171234567, 639171234567 → 09171234567. null if it isn't a Philippine mobile number. */
export function normalizePhone(v: unknown): string | null {
  const d = (typeof v === "string" ? v : "").replace(/[\s()-]/g, "");
  const m = /^(?:\+?63|0)(9\d{9})$/.exec(d);
  return m ? `0${m[1]}` : null;
}

export const MAX_LINES = 30;
export const MAX_ORDER_TOTAL = 2_000_000; // ₱20,000: a bigger "online order" is much more likely a mistake or an attack

export function parseOnlineInput(raw: unknown): OnlineInput {
  const bad = () => new UserError("That order couldn't be read. Refresh the page and try again.");
  if (!isObj(raw)) throw bad();
  const slug = text(raw.slug, 48).toLowerCase();
  if (!/^[a-z0-9-]{1,48}$/.test(slug)) throw bad();
  const fulfilment = raw.fulfilment;
  if (fulfilment !== "pickup" && fulfilment !== "delivery") throw bad();
  const payMethod = raw.payMethod;
  if (payMethod !== "cash" && payMethod !== "gcash" && payMethod !== "maya") throw bad();

  if (!Array.isArray(raw.lines) || raw.lines.length === 0) throw new UserError("Add at least one item.");
  if (raw.lines.length > MAX_LINES) throw new UserError("That's a lot of different items. Please split it into two orders.");
  const lines = raw.lines.map((l) => {
    if (!isObj(l)) throw bad();
    const itemId = text(l.itemId, 24);
    const qty = l.qty;
    if (!/^[a-f0-9]{24}$/i.test(itemId) || typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > 50) throw bad();
    const ids = Array.isArray(l.choiceIds) ? l.choiceIds : [];
    if (ids.length > 30 || ids.some((c) => typeof c !== "string" || !/^[a-f0-9]{24}$/i.test(c))) throw bad();
    return { itemId, qty, choiceIds: ids as string[] };
  });

  const c = isObj(raw.customer) ? raw.customer : {};
  const name = text(c.name, 60);
  if (name.length < 2) throw new UserError("Enter your name.");
  const phone = normalizePhone(c.phone);
  if (!phone) throw new UserError("Enter a Philippine mobile number, like 0917 123 4567.");
  const address = text(c.address, 200);
  if (fulfilment === "delivery" && address.length < 8) throw new UserError("Enter your complete delivery address.");

  return {
    slug,
    fulfilment,
    customer: { name, phone, address: fulfilment === "delivery" ? address : "", landmark: fulfilment === "delivery" ? text(c.landmark, 80) : "", note: text(c.note, 200) },
    lines,
    payMethod,
    website: text(raw.website, 80),
  };
}

export type PricedOnline = { lines: PricedLine[]; subtotal: number; fee: number; total: number };

export function priceOnline(input: OnlineInput, menu: MenuData, s: OnlineSettings): PricedOnline {
  if (!s.enabled) throw new UserError("This shop isn't taking online orders.");
  if (!s.accepting) throw new UserError("The shop isn't taking orders right now. Please try again later.");
  if (input.fulfilment === "pickup" && !s.pickup) throw new UserError("Pickup isn't available. Choose delivery.");
  if (input.fulfilment === "delivery" && !s.delivery) throw new UserError("Delivery isn't available. Choose pickup.");

  const lines = priceLines(input.lines, menu);
  const subtotal = lines.reduce((t, l) => t + l.total, 0);
  if (subtotal < s.minOrder) throw new UserError(`The minimum order is ₱${(s.minOrder / 100).toFixed(2)}.`);
  const fee = input.fulfilment === "delivery" ? s.deliveryFee : 0;
  const total = subtotal + fee;
  if (total > MAX_ORDER_TOTAL) throw new UserError("That's too big for an online order. Please call the shop.");
  return { lines, subtotal, fee, total };
}

// ---------- Status flow ----------

export const STATUS_LABEL: Record<OnlineStatus, string> = {
  new: "Order received",
  accepted: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  completed: "Completed",
  cancelled: "Cancelled",
};

/** Where an order can go next. Delivery orders pass through "out for delivery"; pickup orders don't. */
export function nextStatuses(status: OnlineStatus, fulfilment: "pickup" | "delivery"): OnlineStatus[] {
  switch (status) {
    case "new": return ["accepted", "cancelled"];
    case "accepted": return ["ready", "cancelled"];
    case "ready": return fulfilment === "delivery" ? ["out_for_delivery", "cancelled"] : ["completed", "cancelled"];
    case "out_for_delivery": return ["completed", "cancelled"];
    default: return [];
  }
}
export const isOpen = (s: OnlineStatus) => s !== "completed" && s !== "cancelled";

type Saved = Partial<{ enabled: boolean; configured: boolean; accepting: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; note: string }>;

/** What a shop's ordering is really set to. It starts switched on (pickup) until the owner saves a choice. */
export function onlineSettings(o?: Saved | null) {
  return {
    enabled: o?.configured ? !!o.enabled : true,
    accepting: o?.accepting !== false,
    pickup: o?.pickup !== false,
    delivery: !!o?.delivery,
    deliveryFee: o?.deliveryFee ?? 0,
    minOrder: o?.minOrder ?? 0,
    note: o?.note ?? "",
  };
}
