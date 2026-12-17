"use server";

import { revalidatePath } from "next/cache";
import { audit, type Actor } from "../audit";
import { requireActiveEditor } from "../guards";
import { db, oid, type OrderDoc, type ShiftDoc } from "../models";
import { receiptNo } from "../pricing";
import { approvedBy } from "../approval";
import { drawerExpected, getOpenShift, mayUseShift, summarizeShift } from "../register";
import { voidPaidOrder } from "../sales";
import { getDevice, getStaff } from "../session";
import { isObjectId, pesos, safeAction, safeCall, str, UserError, type ActionState } from "../validate";

export type ShiftMove = { type: "in" | "out"; amount: number; reason: string; by: string; when: string };
export type ShiftSale = { id: string; receiptNo: string; when: string; total: number; method: string; items: string; voided: boolean };

async function counter() {
  const [device, staff] = await Promise.all([getDevice(), getStaff()]);
  if (!device || !staff) throw new UserError("The register is locked. Enter your PIN.");
  const shift = await getOpenShift(staff.businessId, staff.registerId);
  if (!shift) throw new UserError("No shift is open.");
  if (!mayUseShift(staff, shift)) throw new UserError(`This is ${shift.openedBy.name}'s shift.`);
  return { staff, shift };
}

/** The sales rung up on this register's open shift, newest first. */
export async function shiftSales(): Promise<{ ok: true; sales: ShiftSale[]; moves: ShiftMove[]; needsPin: boolean } | { ok: false; error: string }> {
  return safeCall(async () => {
    const { staff, shift } = await counter();
    const { Order } = await db();
    const rows = await Order.find({ businessId: oid(staff.businessId), shiftId: shift._id }).sort({ createdAt: -1 }).limit(200).lean<OrderDoc[]>();
    return {
      needsPin: staff.role === "cashier",
      moves: [...(shift.moves ?? [])].reverse().map((m) => ({ type: m.type, amount: m.amount, reason: m.reason, by: m.by.name, when: new Date(m.at).toISOString() })),
      sales: rows.map((o) => ({
        id: String(o._id),
        receiptNo: receiptNo(o.seq),
        when: o.createdAt.toISOString(),
        total: o.total,
        method: o.payment.method,
        items: o.lines.map((l) => `${l.qty} × ${l.name}`).join(", "),
        voided: o.status === "voided",
      })),
    };
  });
}

/** A cashier needs a manager or the owner to type their PIN; managers and the owner void directly. */
export async function voidSale(orderId: string, reason: string, approverPin: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return safeCall(async () => {
    const { staff, shift } = await counter();
    const why = String(reason ?? "").trim().slice(0, 120);
    if (!isObjectId(orderId)) throw new UserError("Unknown sale.");
    if (why.length < 3) throw new UserError("Say why you're voiding it.");
    const bid = oid(staff.businessId);
    const me: Actor = staff.staffId ? { kind: "staff", id: staff.staffId, name: staff.name } : { kind: "user", id: staff.userId ?? "", name: staff.name };

    const approver = await approvedBy(staff, approverPin);

    const order = await voidPaidOrder(staff.businessId, String(shift._id), orderId, me, why);
    if (!order) throw new UserError("That sale is already voided, or it's from another shift.");
    await audit(staff.businessId, me, "order.void", receiptNo(order.seq), { total: order.total, reason: why, approvedBy: approver });
    revalidatePath("/pos");
    return {};
  });
}

/** Cash put into or taken out of the drawer. Taking cash out needs a manager or owner for cashiers. */
export async function moveCash(type: "in" | "out", amount: string, reason: string, approverPin: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return safeCall(async () => {
    const { staff, shift } = await counter();
    const cents = pesos(amount, 1_000_000);
    const why = String(reason ?? "").trim().slice(0, 120);
    if (type !== "in" && type !== "out") throw new UserError("Choose cash in or cash out.");
    if (!cents) throw new UserError("Enter the amount.");
    if (why.length < 3) throw new UserError("Say what it's for.");
    const me: Actor = staff.staffId ? { kind: "staff", id: staff.staffId, name: staff.name } : { kind: "user", id: staff.userId ?? "", name: staff.name };
    const approver = type === "out" ? await approvedBy(staff, approverPin) : me.name;
    const { Shift } = await db();
    const res = await Shift.updateOne(
      { businessId: oid(staff.businessId), _id: shift._id, status: "open" },
      { $push: { moves: { type, amount: cents, reason: why, by: me, approvedBy: approver, at: new Date() } } },
    );
    if (res.matchedCount !== 1) throw new UserError("This shift was already closed.");
    await audit(staff.businessId, me, `cash.${type}`, String(shift._id), { amount: cents, reason: why, approvedBy: approver });
    return {};
  });
}

/** For a shift someone forgot to close: the owner or a manager counts the drawer and closes it from the back office. */
export async function closeShiftFromOffice(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    const id = str(form.get("shiftId"), 24);
    const counted = pesos(form.get("countedCash"), 1_000_000);
    if (!isObjectId(id)) throw new UserError("Unknown shift.");
    if (counted === null) throw new UserError("Enter the cash counted in the drawer.");
    const { Shift } = await db();
    const bid = oid(u.businessId);
    const shift = await Shift.findOne({ businessId: bid, _id: oid(id), status: "open" }).lean<ShiftDoc>();
    if (!shift) throw new UserError("This shift is already closed.");
    const summary = await summarizeShift(u.businessId, id);
    const expected = drawerExpected(shift, summary.cashSales);
    const actor = { kind: "user", id: u.userId, name: u.name } as const;
    const done = await Shift.findOneAndUpdate(
      { businessId: bid, _id: shift._id, status: "open" },
      { $set: { status: "closed", closedAt: new Date(), closedBy: actor, countedCash: counted, expectedCash: expected, summary } },
    );
    if (!done) throw new UserError("This shift is already closed.");
    await audit(u.businessId, actor, "shift.closed", id, { expected, counted, variance: counted - expected, from: "back office" });
    revalidatePath("/app/reports");
    return { ok: true, message: "Shift closed." };
  });
}
