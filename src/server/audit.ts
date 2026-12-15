import { db, oid } from "./models";

export type Actor = { kind: "user" | "staff" | "hq" | "system"; id: string; name: string };

/** Append-only record of who did what. Never throws into the caller's flow. */
export async function audit(businessId: string, actor: Actor, action: string, target = "", meta: Record<string, unknown> = {}) {
  try {
    const { AuditLog } = await db();
    await AuditLog.create({ businessId: oid(businessId), actor, action, target, meta });
  } catch (err) {
    console.error("[audit] failed", action, err);
  }
}
