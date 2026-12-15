"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { requireActiveOwner } from "../guards";
import { db, oid } from "../models";
import { fmtLimit, limitsFor } from "../plans";
import { destroyStaffSession, getDevice, pairDevice } from "../session";
import { isObjectId, safeAction, str, UserError, type ActionState } from "../validate";

export async function createRegister(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveOwner();
    const name = str(form.get("name"), 40) || "Register";
    const { Register, Branch } = await db();
    const bid = oid(u.businessId);
    const limit = limitsFor(u.business.plan).registers;
    if ((await Register.countDocuments({ businessId: bid })) >= limit) {
      throw new UserError(`Your ${limitsFor(u.business.plan).label} plan allows ${fmtLimit(limit)} register${limit === 1 ? "" : "s"}. Upgrade to add more.`);
    }
    const branch = await Branch.findOne({ businessId: bid }).lean();
    if (!branch) throw new UserError("No branch found.");
    await Register.create({ businessId: bid, branchId: branch._id, name });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "register.created", name);
    revalidatePath("/app/registers");
    return { ok: true, message: `${name} added.` };
  });
}

/** Turns the browser the owner is using right now into this register. */
export async function pairThisDevice(form: FormData): Promise<void> {
  const u = await requireActiveOwner();
  const id = str(form.get("registerId"), 24);
  if (!isObjectId(id)) throw new UserError("Unknown register.");
  await destroyStaffSession();
  await pairDevice(u.businessId, id);
  await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "register.paired", id);
  redirect("/pos");
}

/** Unpairs a register: the old tablet's device cookie stops working immediately. */
export async function unpairRegister(form: FormData): Promise<void> {
  await safeAction(async () => {
    const u = await requireActiveOwner();
    const id = str(form.get("registerId"), 24);
    if (!isObjectId(id)) throw new UserError("Unknown register.");
    const { Register, Session } = await db();
    const bid = oid(u.businessId);
    await Register.updateOne({ businessId: bid, _id: oid(id) }, { $set: { deviceTokenHash: null, pairedAt: null } });
    await Session.deleteMany({ businessId: bid, kind: "staff", registerId: oid(id) });
    const here = await getDevice();
    if (here?.registerId === id) await destroyStaffSession();
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "register.unpaired", id);
  });
  revalidatePath("/app/registers");
}
