"use server";

import { db, oid } from "../models";
import { requireUser } from "../guards";
import { safeAction, UserError, type ActionState } from "../validate";

/** The Android app calls this after sign-in with the phone's push token. One token belongs to one business at a time. */
export async function registerPushToken(token: string, platform: "android" | "ios" = "android"): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireUser();
    if (typeof token !== "string" || token.length < 20 || token.length > 4096 || /\s/.test(token)) throw new UserError("Bad token.");
    const { PushToken } = await db();
    const bid = oid(u.businessId);
    // If the phone was used by another business before, move it (the token is a device id, not a secret of a business).
    await PushToken.deleteMany({ businessId: { $ne: bid }, token });
    await PushToken.updateOne({ businessId: bid, token }, { $set: { userId: oid(u.userId), platform: platform === "ios" ? "ios" : "android" } }, { upsert: true });
    return { ok: true };
  });
}
