import type { Types } from "mongoose";
import { db, oid, type VoucherDoc } from "./models";
import type { VoucherDef } from "@/lib/money";

export const normCode = (v: unknown) => (typeof v === "string" ? v.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20) : "");

/** Why a voucher can't be used right now, or null if it can. Pure so it can be tested. */
export function voucherProblem(v: Pick<VoucherDoc, "active" | "expiresAt" | "maxUses" | "uses">, now = new Date()): string | null {
  if (!v.active) return "That voucher is turned off.";
  if (v.expiresAt && v.expiresAt.getTime() < now.getTime()) return "That voucher has expired.";
  if (v.maxUses > 0 && v.uses >= v.maxUses) return "That voucher has been used up.";
  return null;
}

export const toDef = (v: VoucherDoc): VoucherDef => ({ code: v.code, kind: v.kind, value: v.value, minSpend: v.minSpend });

export async function findVoucher(businessId: string, code: string): Promise<VoucherDoc | null> {
  const c = normCode(code);
  if (c.length < 3) return null;
  const { Voucher } = await db();
  return Voucher.findOne({ businessId: oid(businessId), code: c }).lean<VoucherDoc>();
}

/** Take one use. Only succeeds while there is still a use left, so two registers can't both spend the last one. */
export async function claimVoucher(businessId: string, id: Types.ObjectId): Promise<boolean> {
  const { Voucher } = await db();
  const res = await Voucher.updateOne(
    { businessId: oid(businessId), _id: id, active: true, $or: [{ maxUses: 0 }, { $expr: { $lt: ["$uses", "$maxUses"] } }] },
    { $inc: { uses: 1 } },
  );
  return res.modifiedCount === 1;
}

export async function releaseVoucher(businessId: string, id: Types.ObjectId): Promise<void> {
  const { Voucher } = await db();
  await Voucher.updateOne({ businessId: oid(businessId), _id: id, uses: { $gt: 0 } }, { $inc: { uses: -1 } });
}
