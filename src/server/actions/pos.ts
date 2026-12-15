"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { db, oid } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { createStaffSession, destroyStaffSession, getDevice, getUser } from "../session";
import { isObjectId, pin as vPin, safeAction, str, UserError, type ActionState } from "../validate";

const MAX_TRIES = 5;
const LOCK_MS = 5 * 60_000;

/** Cashier unlocks the register with their PIN. Only works on a paired device. */
export async function pinLogin(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const device = await getDevice();
    if (!device) throw new UserError("This device isn't a register. Ask the owner to pair it.");
    const staffId = str(form.get("staffId"), 24);
    const p = vPin(form.get("pin"));
    if (!isObjectId(staffId) || !p) throw new UserError("Wrong PIN.");

    const key = `pin:${device.registerId}:${staffId}`;
    const regKey = `pinreg:${device.registerId}`;
    if ((await isLocked(key, MAX_TRIES)) || (await isLocked(regKey, 20))) {
      throw new UserError("Too many wrong PINs. Wait 5 minutes or ask the owner.");
    }

    const { Staff, Business, Register } = await db();
    const bid = oid(device.businessId);
    const [staff, business] = await Promise.all([
      Staff.findOne({ businessId: bid, _id: oid(staffId), active: true }).select("+pinHash").lean<{ _id: unknown; name: string; pinHash: string }>(),
      Business.findById(bid).lean<{ status: string }>(),
    ]);
    if (business?.status !== "active") throw new UserError("This account is suspended. Message Sinop support.");
    if (!staff || !(await bcrypt.compare(p, staff.pinHash))) {
      await Promise.all([fail(key, LOCK_MS), fail(regKey, LOCK_MS)]);
      throw new UserError("Wrong PIN.");
    }
    await clear(key);
    await createStaffSession({ businessId: device.businessId, registerId: device.registerId, staffId });
    await Register.updateOne({ businessId: bid, _id: oid(device.registerId) }, { $set: { lastSeenAt: new Date() } });
    await audit(device.businessId, { kind: "staff", id: staffId, name: staff.name }, "register.unlocked", device.registerName);
  });
  if (res.ok) redirect("/pos");
  return res;
}

/** The signed-in owner opens the register on a paired device without a PIN. */
export async function ownerOpenRegister(): Promise<void> {
  const [device, user] = await Promise.all([getDevice(), getUser()]);
  if (!device || !user || user.businessId !== device.businessId || user.role !== "owner") redirect("/pos");
  if (user.business.status !== "active") redirect("/pos");
  await createStaffSession({ businessId: device.businessId, registerId: device.registerId, userId: user.userId });
  await audit(device.businessId, { kind: "user", id: user.userId, name: user.name }, "register.unlocked", device.registerName);
  redirect("/pos");
}

export async function lockRegister(): Promise<void> {
  await destroyStaffSession();
  redirect("/pos");
}
