"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { db, oid } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { getDevice, getUser, ownerLocked, setOwnerUnlock } from "../session";
import { newPin, pin as vPin, safeAction, UserError, weakPin, type ActionState } from "../validate";

const backTo = (v: FormDataEntryValue | null) => (v === "/pos" || v === "/app/staff" || v === "/app/billing" ? v : "/app");

/** Called when the register is opened: the next trip to the back office asks for the PIN again. */
export async function closeBackOffice(): Promise<void> {
  const [u, device] = await Promise.all([getUser(), getDevice()]);
  if (!u || device?.businessId !== u.businessId || !u.unlockedUntil) return;
  await setOwnerUnlock(false);
  revalidatePath("/app", "layout"); // drop any back office screens kept on the phone
}

/** The owner types their PIN to use the back office on a register. */
export async function unlockOwner(_prev: ActionState, form: FormData): Promise<ActionState> {
  const next = backTo(form.get("next"));
  const res = await safeAction(async () => {
    const u = await getUser();
    if (!u) redirect("/login");
    const key = `ownerpin:${u.userId}`;
    if (await isLocked(key, 5)) throw new UserError("Too many wrong PINs. Wait 5 minutes.");
    const { User } = await db();
    const row = await User.findById(u.userId).select("+pinHash").lean<{ pinHash?: string }>();
    const p = vPin(form.get("pin"));
    if (!p || !row?.pinHash || !(await bcrypt.compare(p, row.pinHash))) {
      await fail(key, 5 * 60_000);
      throw new UserError("Wrong PIN.");
    }
    await clear(key);
    await setOwnerUnlock(true);
  });
  if (res.ok) {
    revalidatePath("/", "layout");
    redirect(next);
  }
  return res;
}

/** First-time setup, or a change from a place the owner has already proven themself. */
export async function saveOwnerPin(_prev: ActionState, form: FormData): Promise<ActionState> {
  const next = form.get("next");
  const res = await safeAction(async () => {
    const u = await getUser();
    if (!u) redirect("/login");
    const { User } = await db();
    const row = await User.findById(u.userId).select("+pinHash").lean<{ pinHash?: string }>();
    if (row?.pinHash && (await ownerLocked(u))) throw new UserError("Enter your current PIN first.");
    const p = newPin(form.get("pin"));
    if (!p) throw new UserError("Use 4 digits.");
    if (weakPin(p)) throw new UserError("That PIN is too easy to guess. Try another.");
    if (p !== vPin(form.get("confirm"))) throw new UserError("The two PINs don't match.");
    await User.updateOne({ _id: oid(u.userId), businessId: oid(u.businessId) }, { $set: { pinHash: await bcrypt.hash(p, 10), bioKeys: [] } });
    const device = await getDevice();
    if (device?.businessId === u.businessId) await setOwnerUnlock(true);
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "owner.pin_saved", u.name);
    return { ok: true, message: "Owner PIN saved." };
  });
  if (res.ok && next) {
    revalidatePath("/", "layout");
    redirect(backTo(next));
  }
  return res;
}
