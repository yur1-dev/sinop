import { db, oid, type CategoryDoc, type ItemDoc, type OptionGroupDoc } from "./models";

// Plain, serializable menu shapes passed from server to client components. Money in centavos.
export type MenuCategory = { id: string; name: string };
export type MenuChoice = { id: string; label: string; price: number };
export type MenuOptionGroup = { id: string; name: string; type: "single" | "multi"; required: boolean; max: number | null; choices: MenuChoice[] };
export type MenuItemData = {
  id: string;
  categoryId: string | null;
  name: string;
  description: string;
  price: number;
  optionGroupIds: string[];
  imageUrl: string;
  swatch: string;
  available: boolean;
};
export type MenuData = { categories: MenuCategory[]; groups: MenuOptionGroup[]; items: MenuItemData[] };

export async function getMenu(businessId: string): Promise<MenuData> {
  const { Category, OptionGroup, Item } = await db();
  const bid = oid(businessId);
  const [cats, groups, items] = await Promise.all([
    Category.find({ businessId: bid }).sort({ sort: 1, name: 1 }).lean<CategoryDoc[]>(),
    OptionGroup.find({ businessId: bid }).sort({ name: 1 }).lean<OptionGroupDoc[]>(),
    Item.find({ businessId: bid, active: true }).sort({ sort: 1, name: 1 }).collation({ locale: "en", numericOrdering: true }).lean<ItemDoc[]>(),
  ]);
  return {
    categories: cats.map((c) => ({ id: String(c._id), name: c.name })),
    groups: groups.map((g) => ({
      id: String(g._id),
      name: g.name,
      type: g.type,
      required: g.required,
      max: g.max ?? null,
      choices: g.choices.map((c) => ({ id: String(c._id), label: c.label, price: c.price })),
    })),
    items: items.map((i) => ({
      id: String(i._id),
      categoryId: i.categoryId ? String(i.categoryId) : null,
      name: i.name,
      description: i.description,
      price: i.price,
      optionGroupIds: i.optionGroupIds.map(String),
      imageUrl: i.image?.url ?? "",
      swatch: i.swatch,
      available: i.available,
    })),
  };
}

export async function countActiveItems(businessId: string): Promise<number> {
  const { Item } = await db();
  return Item.countDocuments({ businessId: oid(businessId), active: true });
}
