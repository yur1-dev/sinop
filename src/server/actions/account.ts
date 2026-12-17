"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireUser } from "../guards";
import { db, oid } from "../models";
import { safeAction, str, UserError, type ActionState } from "../validate";

/** Change the signed-in person's own display name. */
export async function updateMyName(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireUser();
    const name = str(form.get("name"), 80);
    if (name.length < 2) throw new UserError("Enter your name.");
    const { User } = await db();
    await User.updateOne({ _id: oid(u.userId) }, { $set: { name } });
    await audit(u.businessId, { kind: "user", id: u.userId, name }, "user.name_changed");
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved." };
  });
}
