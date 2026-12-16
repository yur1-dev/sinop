"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { db, oid } from "../models";
import { requireActiveEditor } from "../guards";
import { limitsFor } from "../plans";
import { normCode } from "../vouchers";
import { isObjectId, pesos, safeAction, UserError, type ActionState } from "../validate";

export async function createVoucher(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!limitsFor(u.business.plan).inventory) throw new UserError("Vouchers are on the Growth plan.");
    const code = normCode(form.get("code"));
    const kind = form.get("kind") === "amount" ? "amount" : "percent";
    if (code.length < 3) throw new UserError("Code must be 3 to 20 letters or numbers, like WELCOME10.");
    let value: number;
    if (kind === "percent") {
      value = Number(String(form.get("value") ?? "").trim());
      if (!Number.isInteger(value) || value < 1 || value > 100) throw new UserError("A percent voucher must be a whole number from 1 to 100.");
    } else {
      const c = pesos(form.get("value"), 100_000);
      if (c === null || c < 100) throw new UserError("Enter the peso amount off, like 50.");
      value = c;
    }
    const min = pesos(form.get("minSpend") || "0", 100_000);
    if (min === null) throw new UserError("Enter the minimum spend in pesos, or leave it 0.");
    const maxUses = Number(String(form.get("maxUses") || "0").trim());
    if (!Number.isInteger(maxUses) || maxUses < 0 || maxUses > 1_000_000) throw new UserError("Max uses must be a whole number. 0 means no limit.");
    const exp = String(form.get("expires") ?? "").trim();
    let expiresAt: Date | null = null;
    if (exp) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) throw new UserError("Pick the last day the voucher works.");
      expiresAt = new Date(`${exp}T23:59:59+08:00`); // end of that day, Manila time
      if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() < Date.now()) throw new UserError("The last day can't be in the past.");
    }
    const { Voucher } = await db();
    const bid = oid(u.businessId);
    if ((await Voucher.countDocuments({ businessId: bid })) >= 200) throw new UserError("That's the limit of 200 vouchers. Delete old ones first.");
    try {
      await Voucher.create({ businessId: bid, code, kind, value, minSpend: min, maxUses, expiresAt });
    } catch (e) {
      if ((e as { code?: number }).code === 11000) throw new UserError("You already have a voucher with that code.");
      throw e;
    }
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "voucher.create", code, { kind, value, min, maxUses });
    revalidatePath("/app/vouchers");
    return { ok: true, message: `Voucher ${code} is ready.` };
  });
}

export async function setVoucherActive(id: string, active: boolean): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("That didn't work. Refresh and try again.");
    const { Voucher } = await db();
    await Voucher.updateOne({ businessId: oid(u.businessId), _id: oid(id) }, { $set: { active: !!active } });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, active ? "voucher.on" : "voucher.off", id, {});
    revalidatePath("/app/vouchers");
    return { ok: true };
  });
}

export async function deleteVoucher(id: string): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("That didn't work. Refresh and try again.");
    const { Voucher } = await db();
    await Voucher.deleteOne({ businessId: oid(u.businessId), _id: oid(id) });
    await audit(u.businessId, { kind: "user", id: u.userId, name: u.name }, "voucher.delete", id, {});
    revalidatePath("/app/vouchers");
    return { ok: true };
  });
}
