import { db, oid, type ShiftDoc, type ShiftSummary } from "./models";

/** The open shift on this register, or null. */
export async function getOpenShift(businessId: string, registerId: string): Promise<ShiftDoc | null> {
  const { Shift } = await db();
  return Shift.findOne({ businessId: oid(businessId), registerId: oid(registerId), status: "open" }).lean<ShiftDoc>();
}

/** The receipt number the next sale will most likely get (the server decides the real one). */
export async function peekNextSeq(businessId: string): Promise<number> {
  const { Order } = await db();
  const last = await Order.findOne({ businessId: oid(businessId) }).sort({ seq: -1 }).select("seq").lean<{ seq: number }>();
  return Math.max(0, last?.seq ?? 0) + 1;
}

/** Totals for one shift, straight from its paid orders. */
export async function summarizeShift(businessId: string, shiftId: string): Promise<ShiftSummary> {
  const { Order } = await db();
  const rows = await Order.aggregate<{ _id: string; orders: number; sales: number; discounts: number }>([
    { $match: { businessId: oid(businessId), shiftId: oid(shiftId), status: "paid" } },
    {
      $group: {
        _id: "$payment.method",
        orders: { $sum: 1 },
        sales: { $sum: "$total" },
        discounts: { $sum: "$discount.amount" },
      },
    },
  ]);
  const by = (m: string) => rows.find((r) => r._id === m)?.sales ?? 0;
  return {
    orders: rows.reduce((s, r) => s + r.orders, 0),
    sales: rows.reduce((s, r) => s + r.sales, 0),
    cashSales: by("cash"),
    gcashSales: by("gcash"),
    mayaSales: by("maya"),
    discounts: rows.reduce((s, r) => s + r.discounts, 0),
  };
}

/** Cash added minus cash taken out during the shift. */
export function netMoves(shift: Pick<ShiftDoc, "moves">): number {
  return (shift.moves ?? []).reduce((s, m) => s + (m.type === "in" ? m.amount : -m.amount), 0);
}

/** What the drawer should hold: starting cash + cash sales + cash in - cash out. */
export function drawerExpected(shift: Pick<ShiftDoc, "openingCash" | "moves">, cashSales: number): number {
  return shift.openingCash + cashSales + netMoves(shift);
}

/** A cashier may only use a shift they opened. Managers and the owner may step into any shift. */
export function mayUseShift(who: { role: string; staffId?: string | null; userId?: string | null }, shift: Pick<ShiftDoc, "openedBy">): boolean {
  return who.role !== "cashier" || shift.openedBy.id === (who.staffId || who.userId);
}
