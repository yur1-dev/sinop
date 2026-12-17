"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { audit, type Actor } from "../audit";
import { requireActiveEditor } from "../guards";
import { db, oid, type OrderDoc, type ShiftDoc } from "../models";
import { receiptNo } from "../pricing";
import { clear, fail, isLocked } from "../rate-limit";
import { getOpenShift, summarizeShift } from "../register";
import { voidPaidOrder } from "../sales";
import { getDevice, getStaff } from "../session";
import { isObjectId, pesos, pin as vPin, safeAction, safeCall, str, UserError, type ActionState } from "../validate";

export type ShiftSale = { id: string; receiptNo: string; when: string; total: number; method: string; items: string; voided: boolean };

async function counter() {
  const [device, staff] = await Promise.all([getDevice(), getStaff()]);
  if (!device || !staff) throw new UserError("The register is locked. Enter your PIN.");
  const shift = await getOpenShift(staff.businessId, staff.registerId);
  if (!shift) throw new UserError("No shift is open.");
  return { staff, shift };
}

/** The sales rung up on this register's open shift, newest first. */
export async function shiftSales(): Promise<{ ok: true; sales: ShiftSale[]; needsPin: boolean } | { ok: false; error: string }> {
  return safeCall(async () => {
    const { staff, shift } = await counter();
    const { Order } = await db();
    const rows = await Order.find({ businessId: oid(staff.businessId), shiftId: shift._id }).sort({ createdAt: -1 }).limit(200).lean<OrderDoc[]>();
    return {
      needsPin: staff.role === "cashier",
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

    let approvedBy = me.name;
    if (staff.role === "cashier") {
      const key = `voidpin:${staff.registerId}`;
      if (await isLocked(key, 5)) throw new UserError("Too many wrong PINs. Wait 5 minutes.");
      const p = vPin(approverPin);
      const { Staff, User } = await db();
      type Person = { name: string; pinHash?: string };
      const [managers, owner] = await Promise.all([
        Staff.find({ businessId: bid, role: "manager", active: true }).select("+pinHash").lean<Person[]>(),
        User.findOne({ businessId: bid, role: "owner" }).select("+pinHash").lean<Person>(),
      ]);
      let found: Person | undefined;
      for (const person of [...managers, ...(owner ? [owner] : [])]) {
        if (p && person.pinHash && (await bcrypt.compare(p, person.pinHash))) {
          found = person;
          break;
        }
      }
      if (!found) {
        await fail(key, 5 * 60_000);
        throw new UserError("That isn't a manager or owner PIN.");
      }
      await clear(key);
      approvedBy = found.name;
    }

    const order = await voidPaidOrder(staff.businessId, String(shift._id), orderId, me, why);
    if (!order) throw new UserError("That sale is already voided, or it's from another shift.");
    await audit(staff.businessId, me, "order.void", receiptNo(order.seq), { total: order.total, reason: why, approvedBy });
    revalidatePath("/pos");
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
    const expected = shift.openingCash + summary.cashSales;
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
