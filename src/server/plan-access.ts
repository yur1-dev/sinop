// After a downgrade nothing is deleted, but only the first registers and staff up to the plan's limit keep working.
import { db, oid } from "./models";
import { limitsFor } from "./plans";

/** Ids of the registers that may sell on this plan: the oldest ones first. */
export async function allowedRegisterIds(businessId: string, plan: string): Promise<Set<string>> {
  const { Register } = await db();
  const rows = await Register.find({ businessId: oid(businessId) }).sort({ createdAt: 1, _id: 1 }).lean<{ _id: unknown }[]>();
  return new Set(rows.slice(0, limitsFor(plan).registers).map((r) => String(r._id)));
}

/** Active staff who may sign in on this plan: the oldest ones first. */
export async function allowedStaff(businessId: string, plan: string) {
  const { Staff } = await db();
  const rows = await Staff.find({ businessId: oid(businessId), active: true }).sort({ createdAt: 1, _id: 1 }).lean<{ _id: unknown; name: string }[]>();
  return { all: rows.length, allowed: rows.slice(0, limitsFor(plan).staff) };
}
