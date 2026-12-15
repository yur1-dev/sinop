"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireHq } from "../guards";
import { db, oid } from "../models";
import { PLAN_IDS } from "../plans";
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
    await Business.updateOne({ _id: oid(id) }, { $set: { plan, billingPeriod } });
    await audit(id, { kind: "hq", id: hq.userId, name: hq.email }, "hq.plan_changed", plan, { billingPeriod });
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
