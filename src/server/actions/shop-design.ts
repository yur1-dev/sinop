"use server";

import { revalidatePath } from "next/cache";
import { SHOP_COLORS } from "@/lib/shop-colors";
import { audit } from "../audit";
import { requireActiveEditor } from "../guards";
import { db, oid, type BusinessDoc } from "../models";
import { deletePhoto, savePicture } from "../storage";
import { safeAction, str, type ActionState } from "../validate";

/** Logo, cover photo, colour and tagline of the public menu page. */
export async function saveShopDesign(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    const { Business } = await db();
    const bid = oid(u.businessId);
    const old = await Business.findOne({ _id: bid }).lean<BusinessDoc>();
    const color = str(form.get("color"), 7);
    const set: Record<string, string> = {
      tagline: str(form.get("tagline"), 120),
      themeColor: (SHOP_COLORS as readonly string[]).includes(color) ? color : SHOP_COLORS[0],
    };
    const stale: string[] = [];
    for (const [field, kind] of [["logo", "logo"], ["cover", "cover"]] as const) {
      const file = form.get(field);
      if (file instanceof File && file.size > 0) {
        const saved = await savePicture(u.businessId, file, kind);
        set[`${field}Url`] = saved.url;
        set[`${field}Key`] = saved.key;
      } else if (form.get(`${field}Remove`) === "1") {
        set[`${field}Url`] = "";
        set[`${field}Key`] = "";
      } else continue;
      const previous = old?.[`${field}Key`];
      if (previous) stale.push(previous);
    }
    await Business.updateOne({ _id: bid }, { $set: set });
    await Promise.all(stale.map(deletePhoto));
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "online.design");
    revalidatePath("/app/online");
    return { ok: true, message: "Saved. Open your page to see it." };
  });
}
