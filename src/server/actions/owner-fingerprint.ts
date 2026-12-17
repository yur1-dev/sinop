"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { hashToken, randomToken } from "../crypto";
import { db, oid } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { getUser, ownerLocked, setOwnerUnlock } from "../session";
import { safeCall, UserError } from "../validate";

/** Makes a secret for this phone to keep behind its fingerprint reader. Only its hash is stored. */
export async function enrollFingerprint(): Promise<{ ok: true; secret: string } | { ok: false; error: string }> {
  return safeCall(async () => {
    const u = await getUser();
    if (!u) throw new UserError("Log in again.");
    if (await ownerLocked(u)) throw new UserError("Enter your PIN first.");
    const secret = randomToken();
    const { User } = await db();
    await User.updateOne(
      { _id: oid(u.userId), businessId: oid(u.businessId) },
      { $push: { bioKeys: { $each: [hashToken(secret)], $slice: -5 } } },
    );
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "owner.fingerprint_on", u.name);
    return { secret };
  });
}

export async function unlockWithFingerprint(secret: string): Promise<{ ok: true } | { ok: false; error: string }> {
  return safeCall(async () => {
    const u = await getUser();
    if (!u) throw new UserError("Log in again.");
    const key = `ownerpin:${u.userId}`;
    if (await isLocked(key, 5)) throw new UserError("Too many wrong tries. Wait 5 minutes.");
    const { User } = await db();
    const hit = typeof secret === "string" && secret.length > 20 && (await User.exists({ _id: oid(u.userId), bioKeys: hashToken(secret) }));
    if (!hit) {
      await fail(key, 5 * 60_000);
      throw new UserError("This fingerprint setup is old. Use your PIN, then turn it on again in Settings.");
    }
    await clear(key);
    await setOwnerUnlock(true);
    revalidatePath("/", "layout");
    return {};
  });
}
