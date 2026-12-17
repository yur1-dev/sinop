"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { db, oid, type BusinessDoc, type OnlineOrderDoc, type OnlineStatus, type OrderDoc, type ShiftDoc } from "../models";
import { getMenu } from "../menu";
import { requireActiveEditor } from "../guards";
import { limitsFor } from "../plans";
import { planState } from "../plan-state";
import { receiptNo } from "../pricing";
import { deductForSale } from "../inventory";
import { notifyBusiness } from "../push";
import { fail, isLocked } from "../rate-limit";
import { clientIp } from "../session";
import { isObjectId, pesos, safeAction, safeCall, UserError, type ActionState } from "../validate";
import { nextStatuses, onlineSettings, parseOnlineInput, priceOnline } from "../online-rules";

const MAX_OPEN_ORDERS = 40; // new + in-progress orders a shop can have at once; protects the owner's phone from a flood
const MAX_OPEN_PER_PHONE = 3;

export type PlaceOnlineResult = { ok: true; token: string; number: number } | { ok: false; error: string };

/** PUBLIC: no login. Everything here treats the request as hostile. */
export async function placeOnlineOrder(raw: unknown): Promise<PlaceOnlineResult> {
  return safeCall(async () => {
    const input = parseOnlineInput(raw);
    // Honeypot: pretend it worked so a bot learns nothing.
    if (input.website) return { token: randomBytes(16).toString("base64url"), number: 0 };

    const ip = await clientIp();
    const ipKey = `oo:ip:${ip}`;
    const phoneKey = `oo:ph:${input.customer.phone}`;
    if ((await isLocked(ipKey, 8)) || (await isLocked(phoneKey, 5))) throw new UserError("Too many orders from this device. Please wait a few minutes or call the shop.");
    await Promise.all([fail(ipKey, 10 * 60_000), fail(phoneKey, 30 * 60_000)]);

    const { Business, OnlineOrder } = await db();
    const biz = await Business.findOne({ slug: input.slug }).lean<BusinessDoc>();
    if (!biz || biz.status !== "active") throw new UserError("This shop isn't available.");
    if (!limitsFor(planState(biz).plan).onlineOrdering) throw new UserError("This shop isn't taking online orders.");
    const bid = biz._id;

    const [menu, open, mine] = await Promise.all([
      getMenu(String(bid)),
      OnlineOrder.countDocuments({ businessId: bid, status: { $in: ["new", "accepted", "ready", "out_for_delivery"] } }),
      OnlineOrder.countDocuments({ businessId: bid, "customer.phone": input.customer.phone, status: { $in: ["new", "accepted", "ready", "out_for_delivery"] } }),
    ]);
    if (open >= MAX_OPEN_ORDERS) throw new UserError("The shop is very busy right now. Please try again in a little while.");
    if (mine >= MAX_OPEN_PER_PHONE) throw new UserError("You already have orders in progress with this shop. Please wait for them to finish.");

    const priced = priceOnline(input, menu, onlineSettings(biz.online));
    const token = randomBytes(16).toString("base64url");

    for (let attempt = 0; attempt < 6; attempt++) {
      const last = await OnlineOrder.findOne({ businessId: bid }).sort({ number: -1 }).select("number").lean<{ number: number }>();
      const number = (last?.number ?? 0) + 1;
      try {
        await OnlineOrder.create({
          businessId: bid,
          number,
          token,
          fulfilment: input.fulfilment,
          customer: input.customer,
          lines: priced.lines.map((l) => ({
            itemId: oid(l.itemId),
            name: l.name,
            qty: l.qty,
            basePrice: l.basePrice,
            choices: l.choices.map((c) => ({ choiceId: oid(c.choiceId), label: c.label, price: c.price })),
            unitPrice: l.unitPrice,
            total: l.total,
          })),
          subtotal: priced.subtotal,
          fee: priced.fee,
          total: priced.total,
          payMethod: input.payMethod,
          history: [{ status: "new", by: "customer" }],
        });
        revalidatePath("/app/online");
        // Fire and forget: tell the owner's phone. A slow or broken push service must never slow down or fail the customer's order.
        void notifyBusiness(String(bid), "New online order", `#${number} · ${input.customer.name} · ₱${(priced.total / 100).toFixed(2)}`);
        return { token, number };
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
      }
    }
    throw new UserError("The shop is busy. Please tap Place order again.");
  });
}

// ---------- Owner / manager ----------

export async function saveOnlineSettings(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!limitsFor(u.business.plan).onlineOrdering) throw new UserError("Online ordering is on the Growth plan.");
    const fee = pesos(form.get("deliveryFee") || "0", 1000);
    const min = pesos(form.get("minOrder") || "0", 10_000);
    if (fee === null || min === null) throw new UserError("Enter the delivery fee and minimum order in pesos, like 40 or 0.");
    const pickup = form.get("pickup") === "on";
    const delivery = form.get("delivery") === "on";
    const enabled = form.get("enabled") === "on";
    if (enabled && !pickup && !delivery) throw new UserError("Turn on pickup, delivery, or both.");
    const { Business } = await db();
    await Business.updateOne(
      { _id: oid(u.businessId) },
      { $set: { "online.configured": true, "online.enabled": enabled, "online.accepting": form.get("accepting") === "on", "online.pickup": pickup, "online.delivery": delivery, "online.deliveryFee": fee, "online.minOrder": min, "online.note": String(form.get("note") ?? "").trim().slice(0, 200) } },
    );
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "online.settings", "", { enabled, pickup, delivery, fee, min });
    revalidatePath("/app/online");
    return { ok: true, message: "Saved." };
  });
}

/** Move an order along (accept, ready, out for delivery) or cancel it. Completing is separate because it records the sale. */
export async function setOnlineStatus(id: string, to: OnlineStatus, reason = ""): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id) || to === "completed") throw new UserError("That didn't work. Refresh and try again.");
    const { OnlineOrder } = await db();
    const bid = oid(u.businessId);
    const cur = await OnlineOrder.findOne({ businessId: bid, _id: oid(id) }).lean<OnlineOrderDoc>();
    if (!cur) throw new UserError("Order not found.");
    if (!nextStatuses(cur.status, cur.fulfilment).includes(to)) throw new UserError("This order already moved on. Refresh to see its latest status.");
    // The status in the filter makes this safe if two people tap at once.
    const res = await OnlineOrder.updateOne(
      { businessId: bid, _id: cur._id, status: cur.status },
      { $set: { status: to, ...(to === "cancelled" ? { cancelReason: reason.trim().slice(0, 120) } : {}) }, $push: { history: { status: to, at: new Date(), by: u.name } } },
    );
    if (res.matchedCount === 0) throw new UserError("This order already moved on. Refresh to see its latest status.");
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, `online.${to}`, `#${cur.number}`, {});
    revalidatePath("/app/online");
    return { ok: true };
  });
}

/** The customer has the food and has paid: record it as a normal sale in the open shift, so reports and the drawer include it. */
export async function completeOnlineOrder(id: string, method: "cash" | "gcash" | "maya", ref: string, shiftId = ""): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id) || !["cash", "gcash", "maya"].includes(method)) throw new UserError("That didn't work. Refresh and try again.");
    const { OnlineOrder, Order, Shift } = await db();
    const bid = oid(u.businessId);
    const cur = await OnlineOrder.findOne({ businessId: bid, _id: oid(id) }).lean<OnlineOrderDoc>();
    if (!cur) throw new UserError("Order not found.");
    if (cur.status === "completed" && cur.saleOrderId) return { ok: true };
    if (!nextStatuses(cur.status, cur.fulfilment).includes("completed")) throw new UserError("Mark it ready (or out for delivery) first.");

    const open = await Shift.find({ businessId: bid, status: "open" }).lean<ShiftDoc[]>();
    if (!open.length) throw new UserError("Open a shift on a register first, so this sale goes in the right drawer.");
    const shift = open.length === 1 ? open[0] : open.find((s) => String(s._id) === shiftId);
    if (!shift) throw new UserError("Choose which register took the money.");

    let cleanRef = "";
    if (method !== "cash") {
      cleanRef = ref.replace(/\s/g, "");
      if (!/^\d{6,13}$/.test(cleanRef)) throw new UserError("Enter the 6 to 13 digit reference number from the payment.");
      if (await Order.exists({ businessId: bid, "payment.ref": cleanRef, status: "paid" })) throw new UserError("That reference number was already used on another order.");
    }

    const clientId = `online-${cur._id}`; // same id = same sale, so a double tap can never charge or count twice
    const actor = { kind: "user", id: u.userId, name: u.name } as const;
    const base = {
      businessId: bid,
      branchId: shift.branchId,
      registerId: shift.registerId,
      shiftId: shift._id,
      clientId,
      orderType: (cur.fulfilment === "delivery" ? "delivery" : "takeout") as "delivery" | "takeout",
      table: "",
      lines: cur.lines,
      subtotal: cur.subtotal,
      fee: cur.fee,
      onlineOrderId: cur._id,
      total: cur.total,
      payment: { method, tendered: cur.total, change: 0, ref: cleanRef },
      cashier: actor,
    };
    let sale: OrderDoc | null = await Order.findOne({ businessId: bid, clientId }).lean<OrderDoc>();
    for (let attempt = 0; !sale && attempt < 6; attempt++) {
      const lastSeq = await Order.findOne({ businessId: bid }).sort({ seq: -1 }).select("seq").lean<{ seq: number }>();
      try {
        sale = (await Order.create({ ...base, seq: Math.max(0, lastSeq?.seq ?? 0) + 1 })).toObject() as OrderDoc;
      } catch (err) {
        const e = err as { code?: number; keyPattern?: Record<string, unknown> };
        if (e.code !== 11000) throw err;
        if (e.keyPattern?.clientId) sale = await Order.findOne({ businessId: bid, clientId }).lean<OrderDoc>();
      }
    }
    if (!sale) throw new UserError("The register is busy. Please tap Complete again.");

    await OnlineOrder.updateOne(
      { businessId: bid, _id: cur._id, status: { $in: ["ready", "out_for_delivery", "accepted"] } },
      { $set: { status: "completed", saleOrderId: oid(String(sale._id)), payMethod: method }, $push: { history: { status: "completed", at: new Date(), by: u.name } } },
    );
    if (limitsFor(u.business.plan).inventory) await deductForSale(u.businessId, cur.lines.map((l) => ({ itemId: String(l.itemId), qty: l.qty })), receiptNo(sale.seq), u.name);
    await audit(u.businessId, actor, "online.completed", `#${cur.number}`, { receipt: receiptNo(sale.seq), method, total: cur.total });
    revalidatePath("/app/online");
    return { ok: true };
  });
}
