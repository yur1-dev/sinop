"use server";

import { revalidatePath } from "next/cache";
import { plans } from "@/lib/site-config";
import { isValidPhPhone } from "@/lib/input-rules";
import { audit } from "../audit";
import { requireActiveOwner } from "../guards";
import { db, oid } from "../models";
import { trialEnd } from "../plan-state";
import { safeAction, str, UserError, type ActionState } from "../validate";

/** One free trial per business, for shops that signed up before trials existed. */
export async function startTrial(): Promise<void> {
  await safeAction(async () => {
    const u = await requireActiveOwner();
    const { Business } = await db();
    // The filter makes a second trial impossible, even with two taps at once.
    const res = await Business.updateOne({ _id: oid(u.businessId), trialEndsAt: null, plan: "starter" }, { $set: { trialEndsAt: trialEnd() } });
    if (res.modifiedCount) await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "billing.trial_started");
  });
  revalidatePath("/app", "layout");
}

/** The owner says which plan they paid for (or want). HQ checks the money and switches it on. */
export async function requestUpgrade(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveOwner();
    const plan = str(form.get("plan"), 10);
    const period = str(form.get("period"), 10);
    const found = plans.find((p) => p.id === plan && p.id !== "starter");
    if (!found) throw new UserError("Pick a plan.");
    if (period !== "monthly" && period !== "yearly" && !(period === "weekly" && found.weekly)) throw new UserError("Pick how often you pay.");
    const phone = str(form.get("phone"), 30);
    if (!isValidPhPhone(phone)) throw new UserError("Enter a Philippine number, like 0917 123 4567.");
    const ref = str(form.get("ref"), 40);
    if (process.env.SINOP_PAY_GCASH && ref.length < 6) throw new UserError("Enter the reference number from your GCash receipt.");
    const { Business } = await db();
    await Business.updateOne({ _id: oid(u.businessId) }, { $set: { upgradeRequest: { plan, period, phone, ref, at: new Date() } } });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "billing.upgrade_requested", plan, { period });
    revalidatePath("/app", "layout");
    return { ok: true, message: "Sent. We'll check it and switch your plan on." };
  });
}
