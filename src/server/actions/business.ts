"use server";

import { revalidatePath } from "next/cache";
import { isValidPhPhone } from "@/lib/input-rules";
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
    const phone = str(form.get("phone"), 30);
    if (phone && !isValidPhPhone(phone)) throw new UserError("Enter a Philippine number, like 0917 123 4567.");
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
          "profile.phone": phone,
          "profile.vatRegistered": form.get("vatRegistered") === "on",
        },
      },
    );
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "business.profile_updated");
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved." };
  });
}
