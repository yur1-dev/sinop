"use server";

import { revalidatePath } from "next/cache";
import { audit } from "../audit";
import { db, oid } from "../models";
import { requireActiveEditor } from "../guards";
import { limitsFor } from "../plans";
import { isObjectId, safeAction, safeCall, UserError, type ActionState } from "../validate";

const UNITS = ["pcs", "g", "kg", "ml", "L"];
const num = (v: FormDataEntryValue | null, max = 10_000_000) => {
  const n = typeof v === "string" ? Number(v.replace(/,/g, "").trim()) : NaN;
  return Number.isFinite(n) && Math.abs(n) <= max ? Math.round(n * 10_000) / 10_000 : null;
};

async function gate() {
  const u = await requireActiveEditor();
  if (!limitsFor(u.business.plan).inventory) throw new UserError("Inventory is on the Growth plan.");
  return u;
}
const who = (u: { userId: string; name: string }) => ({ kind: "user", id: u.userId, name: u.name }) as const;

export async function addStockItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await gate();
    const name = String(form.get("name") ?? "").trim().slice(0, 60);
    const unit = String(form.get("unit") ?? "pcs") as "pcs" | "g" | "kg" | "ml" | "L";
    const qty = num(form.get("qty") || "0");
    const lowAt = num(form.get("lowAt") || "0");
    if (name.length < 2) throw new UserError("Enter a name, like Milk or Coffee beans.");
    if (!UNITS.includes(unit)) throw new UserError("Choose a unit.");
    if (qty === null || qty < 0 || lowAt === null || lowAt < 0) throw new UserError("Enter the amount on hand and the low-stock level as numbers.");
    const { StockItem, StockMove } = await db();
    const bid = oid(u.businessId);
    if ((await StockItem.countDocuments({ businessId: bid, active: true })) >= 500) throw new UserError("That's the limit of 500 stock items.");
    if (await StockItem.exists({ businessId: bid, active: true, name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") })) throw new UserError("You already have a stock item with that name.");
    const s = await StockItem.create({ businessId: bid, name, unit, qty, lowAt });
    if (qty > 0) await StockMove.create({ businessId: bid, stockId: s._id, delta: qty, reason: "set", by: u.name });
    await audit(u.businessId, who(u), "stock.add", name, { unit, qty });
    revalidatePath("/app/stock");
    return { ok: true, message: `Added ${name}.`, fields: {} };
  });
}

/** Add (restock) or remove (waste) a quantity, or set the counted amount. */
export async function moveStock(id: string, mode: "restock" | "waste" | "count", amount: number): Promise<ActionState> {
  return safeAction(async () => {
    const u = await gate();
    if (!isObjectId(id) || !["restock", "waste", "count"].includes(mode) || typeof amount !== "number" || !Number.isFinite(amount) || Math.abs(amount) > 10_000_000) throw new UserError("That didn't work. Refresh and try again.");
    if (amount < 0 || (mode !== "count" && amount === 0)) throw new UserError("Enter an amount above zero.");
    const { StockItem, StockMove } = await db();
    const bid = oid(u.businessId);
    const cur = await StockItem.findOne({ businessId: bid, _id: oid(id), active: true }).lean<{ qty: number; name: string }>();
    if (!cur) throw new UserError("Stock item not found.");
    const delta = mode === "restock" ? amount : mode === "waste" ? -amount : amount - cur.qty;
    if (delta === 0) return { ok: true };
    await StockItem.updateOne({ businessId: bid, _id: oid(id) }, { $inc: { qty: delta } });
    await StockMove.create({ businessId: bid, stockId: oid(id), delta, reason: mode, by: u.name });
    await audit(u.businessId, who(u), `stock.${mode}`, cur.name, { delta });
    revalidatePath("/app/stock");
    return { ok: true };
  });
}

export async function updateStockItem(id: string, name: string, lowAt: number): Promise<ActionState> {
  return safeAction(async () => {
    const u = await gate();
    const n = String(name).trim().slice(0, 60);
    if (!isObjectId(id) || n.length < 2 || !Number.isFinite(lowAt) || lowAt < 0 || lowAt > 10_000_000) throw new UserError("Enter a name and a low-stock level of zero or more.");
    const { StockItem } = await db();
    await StockItem.updateOne({ businessId: oid(u.businessId), _id: oid(id) }, { $set: { name: n, lowAt } });
    revalidatePath("/app/stock");
    return { ok: true };
  });
}

/** Removes it from the list and from every recipe. History stays. */
export async function archiveStockItem(id: string): Promise<ActionState> {
  return safeAction(async () => {
    const u = await gate();
    if (!isObjectId(id)) throw new UserError("That didn't work. Refresh and try again.");
    const { StockItem, Item } = await db();
    const bid = oid(u.businessId);
    await StockItem.updateOne({ businessId: bid, _id: oid(id) }, { $set: { active: false } });
    await Item.updateMany({ businessId: bid }, { $pull: { recipe: { stockId: oid(id) } } });
    await audit(u.businessId, who(u), "stock.remove", id, {});
    revalidatePath("/app/stock");
    return { ok: true };
  });
}

export async function saveRecipe(itemId: string, rows: { stockId: string; qty: number }[]): Promise<ActionState> {
  return safeAction(async () => {
    const u = await gate();
    if (!isObjectId(itemId) || !Array.isArray(rows) || rows.length > 30) throw new UserError("That didn't work. Refresh and try again.");
    const seen = new Set<string>();
    for (const r of rows) {
      if (!r || !isObjectId(r.stockId) || typeof r.qty !== "number" || !Number.isFinite(r.qty) || r.qty <= 0 || r.qty > 1_000_000) throw new UserError("Every ingredient needs an amount above zero.");
      if (seen.has(r.stockId)) throw new UserError("Each ingredient can only be listed once.");
      seen.add(r.stockId);
    }
    const { Item, StockItem } = await db();
    const bid = oid(u.businessId);
    // Only this business's own stock items may go into a recipe.
    const own = await StockItem.countDocuments({ businessId: bid, active: true, _id: { $in: rows.map((r) => oid(r.stockId)) } });
    if (own !== rows.length) throw new UserError("One of those ingredients no longer exists. Refresh and try again.");
    const item = await Item.findOneAndUpdate({ businessId: bid, _id: oid(itemId) }, { $set: { recipe: rows.map((r) => ({ stockId: oid(r.stockId), qty: r.qty })) } }, { new: true }).select("name").lean<{ name: string }>();
    if (!item) throw new UserError("Item not found.");
    await audit(u.businessId, who(u), "recipe.save", item.name, { lines: rows.length });
    revalidatePath("/app/stock");
    return { ok: true };
  });
}
