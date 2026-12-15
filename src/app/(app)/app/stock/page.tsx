import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { db, oid, type ItemDoc } from "@/server/models";
import { getStock } from "@/server/inventory";
import { StockManager, type RecipeItem } from "@/components/app/stock/stock-manager";
import { LockedFeature } from "@/components/app/ui/locked-feature";
import { Boxes } from "lucide-react";

export const metadata = { title: "Stock" };
export const dynamic = "force-dynamic";

export default async function StockPage() {
  const u = await requireUser();
  if (!limitsFor(u.business.plan).inventory) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Stock</h1>
        <LockedFeature
          title="Inventory and recipe costing"
          intro="Know what you have, what each item uses, and when to reorder, without counting shelves at midnight."
          Icon={Boxes}
          points={[
            "Set a recipe once. Every sale takes the ingredients off by itself.",
            "Low-stock warnings before you run out.",
            "Real cost and margin for every item you sell.",
          ]}
          sampleTitle="Stock"
          sample={[
            { a: "Espresso beans", b: "2.4 kg on hand · warn at 1 kg", tag: "OK" },
            { a: "Fresh milk", b: "1.2 L on hand · warn at 3 L", tag: "Low", tone: "warn" },
            { a: "Caramel syrup", b: "6 bottles on hand", tag: "OK" },
            { a: "Cups, 16 oz", b: "140 pcs on hand", tag: "OK" },
          ]}
        />
      </div>
    );
  }
  const { Item } = await db();
  const [stock, items] = await Promise.all([
    getStock(u.businessId),
    Item.find({ businessId: oid(u.businessId), active: true }).sort({ name: 1 }).collation({ locale: "en", numericOrdering: true }).select("name recipe").lean<Pick<ItemDoc, "_id" | "name" | "recipe">[]>(),
  ]);
  const recipes: RecipeItem[] = items.map((i) => ({ id: String(i._id), name: i.name, recipe: (i.recipe ?? []).map((r) => ({ stockId: String(r.stockId), qty: r.qty })) }));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Stock</h1>
        <p className="mt-1 text-[15px] text-muted">What you have on hand, and what each item uses. Every sale takes stock off by itself.</p>
      </div>
      <StockManager stock={stock} items={recipes} canEdit={u.business.status === "active"} />
    </div>
  );
}
