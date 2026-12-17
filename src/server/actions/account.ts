"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { requireUser } from "../guards";
import { db, oid, type UserDoc } from "../models";
import { deletePhoto, savePicture } from "../storage";
import { safeAction, str, UserError, type ActionState } from "../validate";

/** Change the signed-in person's own name, job title and photo. */
export async function updateMyProfile(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireUser();
    const name = str(form.get("name"), 80);
    if (name.length < 2) throw new UserError("Enter your name.");
    const title = str(form.get("title"), 40);
    const { User } = await db();
    const old = await User.findById(oid(u.userId)).lean<UserDoc>();
    const set: Record<string, string> = { name, title };
    const file = form.get("photo");
    if (file instanceof File && file.size > 0) {
      const saved = await savePicture(u.businessId, file, "avatar");
      Object.assign(set, { avatarUrl: saved.url, avatarKey: saved.key });
    } else if (form.get("photoRemove") === "1") {
      Object.assign(set, { avatarUrl: "", avatarKey: "" });
    }
    await User.updateOne({ _id: oid(u.userId) }, { $set: set });
    if ("avatarKey" in set && old?.avatarKey) await deletePhoto(old.avatarKey);
    await audit(u.businessId, { kind: "user", id: u.userId, name }, "user.name_changed");
    revalidatePath("/app", "layout");
    return { ok: true, message: "Saved." };
  });
}
