import { db, oid, type OrderDoc } from "./models";
import { findVoucher, releaseVoucher } from "./vouchers";
import { receiptNo } from "./pricing";
import type { Actor } from "./audit";

/**
 * Cancels a paid sale from a shift that is still open: it leaves the drawer and reports, its stock goes back and its
 * voucher use is returned. The receipt number stays, so numbering never has gaps. Returns null if there is nothing to void.
 */
export async function voidPaidOrder(businessId: string, shiftId: string, orderId: string, by: Actor, reason: string): Promise<OrderDoc | null> {
  const { Order, StockItem, StockMove } = await db();
  const bid = oid(businessId);
  // The status in the filter makes two taps at once safe: only one of them gets the order.
  const order = await Order.findOneAndUpdate(
    { businessId: bid, _id: oid(orderId), shiftId: oid(shiftId), status: "paid" },
    { $set: { status: "voided", voidedAt: new Date(), voidedBy: by, voidReason: reason } },
    { new: true },
  ).lean<OrderDoc>();
  if (!order) return null;
  const ref = receiptNo(order.seq);

  const taken = await StockMove.find({ businessId: bid, reason: "sale", ref }).lean<{ stockId: unknown; delta: number }[]>();
  if (taken.length) {
    await StockItem.bulkWrite(taken.map((m) => ({ updateOne: { filter: { businessId: bid, _id: m.stockId as never }, update: { $inc: { qty: -m.delta } } } })));
    await StockMove.insertMany(taken.map((m) => ({ businessId: bid, stockId: m.stockId, delta: -m.delta, reason: "void", ref, by: by.name })));
  }
  if (order.discount.kind === "voucher") {
    const v = await findVoucher(businessId, order.discount.idNo);
    if (v) await releaseVoucher(businessId, v._id);
  }
  return order;
}
