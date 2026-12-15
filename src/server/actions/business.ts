"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireActiveOwner } from "../guards";
import { db, oid } from "../models";
import { safeAction, str, UserError, type ActionState } from "../validate";

export async function updateBusinessProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveOwner();
    const name = str(form.get("name"), 80);
    const tin = str(form.get("tin"), 20);
    if (name.length < 2) throw new UserError("Enter your business name.");
    if (tin && !/^\d{3}-?\d{3}-?\d{3}(-?\d{3,5})?$/.test(tin)) throw new UserError("TIN looks wrong. Format: 123-456-789-000.");
    const { Business } = await db();
    await Business.updateOne(
      { _id: oid(u.businessId) },
      {
        $set: {
          name,
          "profile.registeredName": str(form.get("registeredName"), 120),
          "profile.tin": tin,
          "profile.address": str(form.get("address"), 240),
          "profile.phone": str(form.get("phone"), 30),
          "profile.vatRegistered": form.get("vatRegistered") === "on",
        },
      },
    );
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "business.profile_updated");
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved." };
  });
}
