"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { db, oid } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { allowedRegisterIds, allowedStaff } from "../plan-access";
import { planState, type PlanFields } from "../plan-state";
import { createStaffSession, destroyStaffSession, getDevice, getUser, setOwnerUnlock } from "../session";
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
    const isOwner = staffId === "owner";
    if ((!isOwner && !isObjectId(staffId)) || !p) throw new UserError("Wrong PIN.");

    const key = `pin:${device.registerId}:${staffId}`;
    const regKey = `pinreg:${device.registerId}`;
    if ((await isLocked(key, MAX_TRIES)) || (await isLocked(regKey, 20))) {
      throw new UserError("Too many wrong PINs. Wait 5 minutes or ask the owner.");
    }

    const { Staff, User, Business, Register } = await db();
    const bid = oid(device.businessId);
    type Person = { _id: unknown; name: string; pinHash: string };
    const [person, business] = await Promise.all([
      isOwner
        ? User.findOne({ businessId: bid, role: "owner", pinHash: { $exists: true } }).select("+pinHash").lean<Person>()
        : Staff.findOne({ businessId: bid, _id: oid(staffId), active: true }).select("+pinHash").lean<Person>(),
      Business.findById(bid).lean<PlanFields & { status: string }>(),
    ]);
    if (business?.status !== "active") throw new UserError("This account is suspended. Message Sinop support.");
    if (!person || !(await bcrypt.compare(p, person.pinHash))) {
      await Promise.all([fail(key, LOCK_MS), fail(regKey, LOCK_MS)]);
      throw new UserError("Wrong PIN.");
    }
    const plan = planState(business).plan;
    if (!(await allowedRegisterIds(device.businessId, plan)).has(device.registerId)) throw new UserError("Your plan doesn't cover this register. The owner can upgrade in Settings.");
    if (!isOwner && !(await allowedStaff(device.businessId, plan)).allowed.some((s) => String(s._id) === staffId)) throw new UserError("Your plan doesn't cover this staff account. The owner can upgrade in Settings.");
    await clear(key);
    const who = isOwner ? { userId: String(person._id) } : { staffId };
    await createStaffSession({ businessId: device.businessId, registerId: device.registerId, ...who });
    // A cashier taking over closes the back office; the owner's PIN opens it.
    const signedIn = await getUser();
    await setOwnerUnlock(isOwner && signedIn?.userId === String(person._id));
    await Register.updateOne({ businessId: bid, _id: oid(device.registerId) }, { $set: { lastSeenAt: new Date() } });
    await audit(device.businessId, { kind: isOwner ? "user" : "staff", id: String(person._id), name: person.name }, "register.unlocked", device.registerName);
  });
  if (res.ok) redirect("/pos");
  return res;
}

export async function lockRegister(): Promise<void> {
  await destroyStaffSession();
  await setOwnerUnlock(false);
  redirect("/pos");
}
