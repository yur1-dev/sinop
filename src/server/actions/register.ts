"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { db, oid, type OrderDoc } from "../models";
import { getMenu } from "../menu";
import { limitsFor } from "../plans";
import { planState, type PlanFields } from "../plan-state";
import { deductForSale } from "../inventory";
import { claimVoucher, findVoucher, releaseVoucher, toDef, voucherProblem, normCode } from "../vouchers";
import { parseOrderInput, priceOrder, receiptNo } from "../pricing";
import { drawerExpected, getOpenShift, mayUseShift, peekNextSeq, summarizeShift } from "../register";
import { getDevice, getStaff, type StaffContext } from "../session";
import { pesos, safeAction, safeCall, UserError, type ActionState } from "../validate";
import type { PlaceOrderResult, ReceiptData } from "@/types/pos";

type BusinessLite = { plan: string; status: string; name: string; profile?: { registeredName?: string; tin?: string; address?: string; phone?: string; vatRegistered?: boolean } };

async function registerContext(): Promise<{ staff: StaffContext; business: BusinessLite; branchId: string; registerName: string }> {
  const [device, staff] = await Promise.all([getDevice(), getStaff()]);
  if (!device || !staff) throw new UserError("The register is locked. Enter your PIN.");
  const { Business } = await db();
  const business = await Business.findById(device.businessId).lean<BusinessLite>();
  if (!business || business.status !== "active") throw new UserError("This account is suspended. Message Sinop support.");
  business.plan = planState(business as PlanFields).plan;
  return { staff, business, branchId: device.branchId, registerName: device.registerName };
}

const actorOf = (s: StaffContext) =>
  s.staffId ? ({ kind: "staff", id: s.staffId, name: s.name } as const) : ({ kind: "user", id: s.userId ?? "", name: s.name } as const);

function toReceipt(o: OrderDoc, business: BusinessLite, branch: string, register: string): ReceiptData {
  return {
    receiptNo: receiptNo(o.seq),
    when: o.createdAt.toISOString(),
    business: {
      name: business.profile?.registeredName || business.name,
      tin: business.profile?.tin ?? "",
      address: business.profile?.address ?? "",
      phone: business.profile?.phone ?? "",
      vatRegistered: !!business.profile?.vatRegistered,
    },
    branch,
    register,
    cashier: o.cashier.name,
    orderType: o.orderType,
    table: o.table,
    lines: o.lines.map((l) => ({ qty: l.qty, name: l.name, choices: l.choices.map((c) => c.label), total: l.total })),
    subtotal: o.subtotal,
    discount: { kind: o.discount.kind, amount: o.discount.amount, idNo: o.discount.idNo, holder: o.discount.holder },
    total: o.total,
    payment: { method: o.payment.method, tendered: o.payment.tendered, change: o.payment.change, ref: o.payment.ref },
  };
}

/**
 * Rings up a sale. The browser sends item ids, quantities and choice ids; the server prices everything itself,
 * numbers the receipt, and records it against the open shift.
 */
export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  return safeCall(async () => {
    const input = parseOrderInput(raw);
    const { staff, business, branchId, registerName } = await registerContext();
    const { Order, Branch } = await db();
    const bid = oid(staff.businessId);

    const branch = (await Branch.findOne({ businessId: bid, _id: oid(branchId) }).lean<{ name: string }>())?.name ?? "";
    const receiptFor = (o: OrderDoc) => ({ receipt: toReceipt(o, business, branch, registerName) });

    // Same clientId = the same order (double tap, retry after a bad connection). Never charge twice.
    const prior = await Order.findOne({ businessId: bid, clientId: input.clientId }).lean<OrderDoc>();
    if (prior) return receiptFor(prior);

    const shift = await getOpenShift(staff.businessId, staff.registerId);
    if (!shift) throw new UserError("No shift is open. Open a shift first.");
    // The word PIN keeps offline sales waiting on the device instead of marking them refused.
    if (!mayUseShift(staff, shift)) throw new UserError(`This is ${shift.openedBy.name}'s shift. They or a manager need to enter their PIN.`);

    const menu = await getMenu(staff.businessId);
    // Voucher: the server looks the code up and decides the amount. The browser's idea of it is never trusted.
    let voucher: Awaited<ReturnType<typeof findVoucher>> = null;
    if (input.discount.kind === "voucher") {
      if (!limitsFor(business.plan).inventory) throw new UserError("Vouchers are on the Growth plan.");
      voucher = await findVoucher(staff.businessId, input.discount.idNo);
      if (!voucher) throw new UserError("That voucher code doesn't exist.");
      const why = voucherProblem(voucher);
      if (why) throw new UserError(why);
    }
    const priced = priceOrder(input, menu, { canPromo: staff.role !== "cashier", voucher: voucher ? toDef(voucher) : null });
    if (priced.payment.ref) {
      const dup = await Order.exists({ businessId: bid, "payment.ref": priced.payment.ref, status: "paid" });
      if (dup) throw new UserError("That reference number was already used on another order.");
    }

    let claimed = false;
    if (voucher) {
      claimed = await claimVoucher(staff.businessId, voucher._id);
      if (!claimed) throw new UserError("That voucher has been used up.");
    }

    const base = {
      businessId: bid,
      branchId: oid(branchId),
      registerId: oid(staff.registerId),
      shiftId: shift._id,
      clientId: input.clientId,
      orderType: input.orderType,
      table: input.orderType === "dine-in" ? input.table : "",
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
      discount: priced.discount,
      total: priced.total,
      payment: priced.payment,
      cashier: actorOf(staff),
    };

    // Receipt numbers must have no gaps. Take the next number; if another register grabbed it first (unique index), try the next.
    for (let attempt = 0; attempt < 6; attempt++) {
      const seq = await peekNextSeq(staff.businessId);
      try {
        const created = await Order.create({ ...base, seq, ...(input.soldAt ? { createdAt: new Date(input.soldAt) } : {}) });
        const doc = created.toObject() as OrderDoc;
        if (limitsFor(business.plan).inventory) await deductForSale(staff.businessId, priced.lines, receiptNo(seq), actorOf(staff).name);
        if (priced.discount.kind !== "none") {
          await audit(staff.businessId, actorOf(staff), "order.discount", receiptNo(seq), {
            kind: priced.discount.kind,
            amount: priced.discount.amount,
            idNo: priced.discount.idNo,
          });
        }
        return receiptFor(doc);
      } catch (err) {
        const e = err as { code?: number; keyPattern?: Record<string, unknown> };
        if (e.code !== 11000) { if (claimed && voucher) await releaseVoucher(staff.businessId, voucher._id); throw err; }
        if (e.keyPattern?.clientId) {
          if (claimed && voucher) await releaseVoucher(staff.businessId, voucher._id);
          const again = await Order.findOne({ businessId: bid, clientId: input.clientId }).lean<OrderDoc>();
          if (again) return receiptFor(again);
        }
        if (!e.keyPattern?.seq) { if (claimed && voucher) await releaseVoucher(staff.businessId, voucher._id); throw err; }
      }
    }
    if (claimed && voucher) await releaseVoucher(staff.businessId, voucher._id);
    throw new UserError("The register is busy. Please tap Confirm again.");
  });
}

export async function openShift(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const { staff, branchId } = await registerContext();
    const cash = pesos(form.get("openingCash"), 100_000);
    if (cash === null) throw new UserError("Enter the starting cash in the drawer, like 1000 or 0.");
    const { Shift } = await db();
    try {
      await Shift.create({
        businessId: oid(staff.businessId),
        branchId: oid(branchId),
        registerId: oid(staff.registerId),
        openedBy: actorOf(staff),
        openingCash: cash,
      });
    } catch (err) {
      if ((err as { code?: number }).code === 11000) throw new UserError("A shift is already open on this register.");
      throw err;
    }
    await audit(staff.businessId, actorOf(staff), "shift.opened", staff.registerId, { openingCash: cash });
    revalidatePath("/pos");
    return { ok: true };
  });
}

/** Counts the drawer and closes the shift. The expected amount is only shown after, so the count is honest. */
export async function closeShift(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const { staff } = await registerContext();
    const counted = pesos(form.get("countedCash"), 1_000_000);
    if (counted === null) throw new UserError("Enter the cash you counted in the drawer.");
    const shift = await getOpenShift(staff.businessId, staff.registerId);
    if (!shift) throw new UserError("There is no open shift.");
    if (!mayUseShift(staff, shift)) throw new UserError(`Only ${shift.openedBy.name}, a manager or the owner can close this shift.`);

    const summary = await summarizeShift(staff.businessId, String(shift._id));
    const expected = drawerExpected(shift, summary.cashSales);
    const { Shift } = await db();
    const done = await Shift.findOneAndUpdate(
      { businessId: oid(staff.businessId), _id: shift._id, status: "open" },
      { $set: { status: "closed", closedAt: new Date(), closedBy: actorOf(staff), countedCash: counted, expectedCash: expected, summary } },
    );
    if (!done) throw new UserError("This shift was already closed.");
    await audit(staff.businessId, actorOf(staff), "shift.closed", String(shift._id), { expected, counted, variance: counted - expected });
    return { ok: true, message: String(shift._id) };
  });
  if (res.ok && res.message) redirect(`/pos?closed=${res.message}`);
  return res;
}

/** Register: is this voucher good right now? Returns what the screen needs to show the discount. Does not use it up. */
export async function checkVoucher(code: string): Promise<{ ok: true; voucher: { code: string; kind: "percent" | "amount"; value: number; minSpend: number } } | { ok: false; error: string }> {
  return safeCall(async () => {
    const { staff, business } = await registerContext();
    if (!limitsFor(business.plan).inventory) throw new UserError("Vouchers are on the Growth plan.");
    const key = `vc:${staff.registerId}`;
    const { isLocked, fail } = await import("../rate-limit");
    if (await isLocked(key, 20)) throw new UserError("Too many wrong codes. Wait a few minutes.");
    const v = await findVoucher(staff.businessId, normCode(code));
    if (!v) { await fail(key, 10 * 60_000); throw new UserError("That voucher code doesn't exist."); }
    const why = voucherProblem(v);
    if (why) throw new UserError(why);
    return { voucher: toDef(v) };
  });
}
