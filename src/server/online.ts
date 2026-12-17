import { db, oid, type BusinessDoc, type OnlineOrderDoc } from "./models";
import { limitsFor } from "./plans";
import { planState } from "./plan-state";
import type { OnlineSettings } from "./online-rules";

const SLUG = /^[a-z0-9-]{1,48}$/;
const TOKEN = /^[A-Za-z0-9_-]{16,40}$/;

export type PublicShop = {
  id: string;
  slug: string;
  name: string;
  phone: string;
  address: string;
  logoUrl: string;
  coverUrl: string;
  color: string;
  tagline: string;
  /** Plan allows ordering AND the owner turned it on. Otherwise the page is a view-only menu. */
  canOrder: boolean;
  settings: OnlineSettings;
};

/** Everything the public page may know about a shop. No account, staff or billing data ever leaves here. */
export async function getPublicShop(slug: string): Promise<PublicShop | null> {
  const s = slug.toLowerCase();
  if (!SLUG.test(s)) return null;
  const { Business } = await db();
  const b = await Business.findOne({ slug: s }).lean<BusinessDoc>();
  if (!b || b.status !== "active") return null;
  return {
    id: String(b._id),
    slug: b.slug,
    name: b.name,
    phone: b.profile?.phone ?? "",
    address: b.profile?.address ?? "",
    logoUrl: b.logoUrl ?? "",
    coverUrl: b.coverUrl ?? "",
    color: b.themeColor || "#0f7a65",
    tagline: b.tagline ?? "",
    canOrder: limitsFor(planState(b).plan).onlineOrdering && !!b.online?.enabled,
    settings: { enabled: !!b.online?.enabled, accepting: b.online?.accepting !== false, pickup: b.online?.pickup !== false, delivery: !!b.online?.delivery, deliveryFee: b.online?.deliveryFee ?? 0, minOrder: b.online?.minOrder ?? 0, note: b.online?.note ?? "" },
  };
}

export type Tracking = {
  number: number;
  status: OnlineOrderDoc["status"];
  fulfilment: "pickup" | "delivery";
  firstName: string;
  lines: { qty: number; name: string; choices: string[]; total: number }[];
  subtotal: number;
  fee: number;
  total: number;
  payMethod: string;
  cancelReason: string;
  placedAt: string;
  history: { status: string; at: string }[];
};

/** The customer's own order, found by shop + secret token together. */
export async function getTracking(shopId: string, token: string): Promise<Tracking | null> {
  if (!TOKEN.test(token)) return null;
  const { OnlineOrder } = await db();
  const o = await OnlineOrder.findOne({ businessId: oid(shopId), token }).lean<OnlineOrderDoc>();
  if (!o) return null;
  return {
    number: o.number,
    status: o.status,
    fulfilment: o.fulfilment,
    firstName: o.customer.name.split(" ")[0],
    lines: o.lines.map((l) => ({ qty: l.qty, name: l.name, choices: l.choices.map((c) => c.label), total: l.total })),
    subtotal: o.subtotal,
    fee: o.fee,
    total: o.total,
    payMethod: o.payMethod,
    cancelReason: o.cancelReason,
    placedAt: o.createdAt.toISOString(),
    history: o.history.map((h) => ({ status: h.status, at: h.at.toISOString() })),
  };
}
