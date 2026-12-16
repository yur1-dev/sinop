import { db, oid, type ItemDoc, type StockItemDoc } from "./models";

export type StockRow = { id: string; name: string; unit: StockItemDoc["unit"]; qty: number; lowAt: number; low: boolean };

/** Stock quantities are shown with at most 2 decimals (grams, ml and fractions of a piece). */
export const fmtQty = (n: number) => String(Math.round(n * 100) / 100);

export async function getStock(businessId: string): Promise<StockRow[]> {
  const { StockItem } = await db();
  const rows = await StockItem.find({ businessId: oid(businessId), active: true }).sort({ name: 1 }).collation({ locale: "en" }).lean<StockItemDoc[]>();
  return rows.map((r) => ({ id: String(r._id), name: r.name, unit: r.unit, qty: r.qty, lowAt: r.lowAt, low: r.lowAt > 0 && r.qty <= r.lowAt }));
}

export type RecipeLine = { stockId: string; qty: number };

/**
 * How much of each stock item a set of sold lines uses. Pure: sold lines × each item's recipe.
 * Items without a recipe use nothing (not every product is tracked).
 */
export function consumption(lines: { itemId: string; qty: number }[], recipes: Map<string, RecipeLine[]>): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) {
    for (const r of recipes.get(l.itemId) ?? []) out.set(r.stockId, (out.get(r.stockId) ?? 0) + r.qty * l.qty);
  }
  return out;
}

/**
 * Take stock off for a finished sale. Never throws into the sale: a stock problem must not lose a sale.
 * `ref` (the receipt number) makes it safe to call twice: the second call finds the moves already there.
 */
export async function deductForSale(businessId: string, lines: { itemId: string; qty: number }[], ref: string, by: string): Promise<void> {
  try {
    const { Item, StockItem, StockMove } = await db();
    const bid = oid(businessId);
    if (await StockMove.exists({ businessId: bid, reason: "sale", ref })) return;
    const ids = [...new Set(lines.map((l) => l.itemId))].map(oid);
    const items = await Item.find({ businessId: bid, _id: { $in: ids } }).select("recipe").lean<Pick<ItemDoc, "_id" | "recipe">[]>();
    const recipes = new Map(items.map((i) => [String(i._id), (i.recipe ?? []).map((r) => ({ stockId: String(r.stockId), qty: r.qty }))]));
    const used = consumption(lines, recipes);
    if (used.size === 0) return;
    await StockItem.bulkWrite([...used].map(([id, q]) => ({ updateOne: { filter: { businessId: bid, _id: oid(id) }, update: { $inc: { qty: -q } } } })));
    await StockMove.insertMany([...used].map(([id, q]) => ({ businessId: bid, stockId: oid(id), delta: -q, reason: "sale", ref, by })));
  } catch (err) {
    console.error("[stock] deduct failed", ref, err);
  }
}
