"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireActiveOwner } from "../guards";
import { db, oid } from "../models";
import { fmtLimit, limitsFor } from "../plans";
import { isObjectId, keep, pin as vPin, safeAction, str, UserError, weakPin, type ActionState } from "../validate";

function checkPin(raw: FormDataEntryValue | null): string {
  const p = vPin(raw);
  if (!p) throw new UserError("PIN must be 4 to 6 digits.");
  if (weakPin(p)) throw new UserError("That PIN is too easy to guess. Avoid 1234, 0000 and the like.");
  return p;
}

export async function createStaff(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const u = await requireActiveOwner();
    const name = str(form.get("name"), 40);
    const role = form.get("role") === "manager" ? "manager" : "cashier";
    if (name.length < 2) throw new UserError("Enter the staff member's name.");
    const p = checkPin(form.get("pin"));

    const { Staff } = await db();
    const bid = oid(u.businessId);
    const limit = limitsFor(u.business.plan).staff;
    if ((await Staff.countDocuments({ businessId: bid, active: true })) >= limit) {
      throw new UserError(`Your ${limitsFor(u.business.plan).label} plan allows ${fmtLimit(limit)} staff. Upgrade to add more.`);
    }
    if (await Staff.exists({ businessId: bid, name })) throw new UserError("Someone with that name already exists.");

    await Staff.create({ businessId: bid, name, role, title: str(form.get("title"), 40), pinHash: await bcrypt.hash(p, 10) });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "staff.created", name, { role });
    revalidatePath("/app/staff");
    return { ok: true, message: `${name} added.` };
  });
  return res.error ? { ...res, fields: keep(form, ["name", "role"]) } : res;
}

/** Name, job title and what they can open. */
export async function updateStaff(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveOwner();
    const id = str(form.get("staffId"), 24);
    if (!isObjectId(id)) throw new UserError("Unknown staff member.");
    const name = str(form.get("name"), 40);
    if (name.length < 2) throw new UserError("Enter the staff member's name.");
    const title = str(form.get("title"), 40);
    const role = form.get("role") === "manager" ? "manager" : "cashier";
    const { Staff } = await db();
    const bid = oid(u.businessId);
    if (await Staff.exists({ businessId: bid, name, _id: { $ne: oid(id) } })) throw new UserError("Someone with that name already exists.");
    const res = await Staff.updateOne({ businessId: bid, _id: oid(id) }, { $set: { name, title, role } });
    if (res.matchedCount !== 1) throw new UserError("Unknown staff member.");
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "staff.updated", name, { role, title });
    revalidatePath("/app/staff");
    return { ok: true, message: "Saved." };
  });
}

export async function resetStaffPin(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveOwner();
    const id = str(form.get("staffId"), 24);
    if (!isObjectId(id)) throw new UserError("Unknown staff member.");
    const p = checkPin(form.get("pin"));
    const { Staff } = await db();
    const res = await Staff.updateOne({ businessId: oid(u.businessId), _id: oid(id) }, { $set: { pinHash: await bcrypt.hash(p, 10) } });
    if (res.matchedCount !== 1) throw new UserError("Unknown staff member.");
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "staff.pin_reset", id);
    revalidatePath("/app/staff");
    return { ok: true, message: "PIN changed." };
  });
}

export async function setStaffActive(form: FormData): Promise<void> {
  await safeAction(async () => {
    const u = await requireActiveOwner();
    const id = str(form.get("staffId"), 24);
    const active = form.get("active") === "true";
    if (!isObjectId(id)) throw new UserError("Unknown staff member.");
    const { Staff } = await db();
    const bid = oid(u.businessId);
    if (active) {
      const limit = limitsFor(u.business.plan).staff;
      if ((await Staff.countDocuments({ businessId: bid, active: true })) >= limit) throw new UserError("Staff limit reached.");
    }
    await Staff.updateOne({ businessId: bid, _id: oid(id) }, { $set: { active } });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, active ? "staff.activated" : "staff.deactivated", id);
  });
  revalidatePath("/app/staff");
}
