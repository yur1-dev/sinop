"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireHq } from "../guards";
import { db, oid, type BusinessDoc } from "../models";
import { PLAN_IDS } from "../plans";
import { addPeriod } from "../plan-state";
import { isObjectId, safeAction, str, UserError } from "../validate";

async function target(form: FormData) {
  const hq = await requireHq();
  const id = str(form.get("businessId"), 24);
  if (!isObjectId(id)) throw new UserError("Unknown business.");
  return { hq, id };
}

export async function hqSetPlan(form: FormData): Promise<void> {
  await safeAction(async () => {
    const { hq, id } = await target(form);
    const plan = str(form.get("plan"), 10);
    const period = str(form.get("billingPeriod"), 10);
    if (!PLAN_IDS.includes(plan as never)) throw new UserError("Unknown plan.");
    const billingPeriod = ["weekly", "monthly", "yearly"].includes(period) ? period : "monthly";
    const { Business } = await db();
    await Business.updateOne({ _id: oid(id) }, { $set: { plan, billingPeriod, paidUntil: null, upgradeRequest: null } });
    await audit(id, { kind: "hq", id: hq.userId, name: hq.email }, "hq.plan_changed", plan, { billingPeriod });
  });
  revalidatePath("/hq");
}

/** Payment checked: switch the requested plan on for one period. Or dismiss the request. */
export async function hqAnswerRequest(form: FormData): Promise<void> {
  await safeAction(async () => {
    const { hq, id } = await target(form);
    const { Business } = await db();
    const b = await Business.findById(oid(id)).lean<BusinessDoc>();
    const req = b?.upgradeRequest;
    if (!b || !req?.plan) throw new UserError("That request is gone.");
    const approve = form.get("answer") === "approve";
    // Renewing the same plan adds to the time left; switching plans starts today.
    const paidUntil = addPeriod(b.plan === req.plan ? b.paidUntil : null, req.period);
    // Matching on the request's time stops a double tap from adding two periods.
    await Business.updateOne({ _id: b._id, "upgradeRequest.at": req.at }, { $set: approve ? { plan: req.plan, billingPeriod: req.period, paidUntil, upgradeRequest: null } : { upgradeRequest: null } });
    await audit(id, { kind: "hq", id: hq.userId, name: hq.email }, approve ? "hq.payment_confirmed" : "hq.request_dismissed", req.plan, { period: req.period, ref: req.ref });
  });
  revalidatePath("/hq");
}

export async function hqSetStatus(form: FormData): Promise<void> {
  await safeAction(async () => {
    const { hq, id } = await target(form);
    const status = form.get("status") === "suspended" ? "suspended" : "active";
    const { Business } = await db();
    await Business.updateOne({ _id: oid(id) }, { $set: { status } });
    await audit(id, { kind: "hq", id: hq.userId, name: hq.email }, `hq.${status}`);
  });
  revalidatePath("/hq");
}

export async function hqSetNote(form: FormData): Promise<void> {
  await safeAction(async () => {
    const { id } = await target(form);
    const { Business } = await db();
    await Business.updateOne({ _id: oid(id) }, { $set: { hqNote: str(form.get("note"), 500) } });
  });
  revalidatePath("/hq");
}
