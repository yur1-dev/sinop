"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { addDemoData, removeDemoData } from "../demo-data";
import { requireActiveOwner } from "../guards";
import { safeAction, UserError, type ActionState } from "../validate";

// Sinop staff only: it writes pretend sales, which a real shop must never have in its books.
async function sinopOwner() {
  const u = await requireActiveOwner();
  if (!u.isHq) throw new UserError("Only Sinop staff can use demo data.");
  return u;
}

export async function demoData(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await sinopOwner();
    const actor = { kind: "user" as const, id: u.userId, name: u.name };
    let message = "Demo data removed.";
    if (form.get("do") === "add") {
      const r = await addDemoData(u.businessId, u.name);
      message = `Added ${r.items} menu items and ${r.orders} sales over the last 7 days.`;
      await audit(u.businessId, actor, "demo.added");
    } else {
      await removeDemoData(u.businessId);
      await audit(u.businessId, actor, "demo.removed");
    }
    revalidatePath("/app", "layout");
    return { ok: true, message };
  });
}
