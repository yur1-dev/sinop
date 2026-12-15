"use server";

import { revalidatePath } from "next/cache";
import { audit, type Actor } from "../audit";
import { requireActiveEditor } from "../guards";
import { db, oid, type ItemDoc } from "../models";
import { fmtLimit, limitsFor } from "../plans";
import type { UserContext } from "../session";
import { deletePhoto, saveItemPhoto } from "../storage";
import { isObjectId, keep, pesos, safeAction, str, SWATCHES, UserError, type ActionState } from "../validate";

const MAX_CATEGORIES = 50;
const MAX_GROUPS = 40;
const MAX_CHOICES = 20;

const actor = (u: UserContext): Actor => ({ kind: "user", id: u.userId, name: u.name });
const done = () => {
  revalidatePath("/app/menu", "layout");
  revalidatePath("/app");
};

function idOrNull(v: FormDataEntryValue | null): string | null {
  const s = str(v, 24);
  return isObjectId(s) ? s : null;
}

// ---------------- Categories ----------------

export async function saveCategory(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    const name = str(form.get("name"), 40);
    const id = idOrNull(form.get("id"));
    if (name.length < 1) throw new UserError("Enter a category name.");
    const { Category } = await db();
    const bid = oid(u.businessId);
    if (await Category.exists({ businessId: bid, name, ...(id ? { _id: { $ne: oid(id) } } : {}) })) {
      throw new UserError("You already have a category with that name.");
    }
    if (id) {
      const r = await Category.updateOne({ businessId: bid, _id: oid(id) }, { $set: { name } });
      if (r.matchedCount !== 1) throw new UserError("Category not found.");
    } else {
      const n = await Category.countDocuments({ businessId: bid });
      if (n >= MAX_CATEGORIES) throw new UserError(`Up to ${MAX_CATEGORIES} categories.`);
      await Category.create({ businessId: bid, name, sort: n });
    }
    await audit(u.businessId, actor(u), id ? "category.renamed" : "category.created", name);
    done();
    return { ok: true, message: id ? "Category renamed." : `${name} added.` };
  });
}

export async function moveCategory(id: string, dir: "up" | "down"): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("Category not found.");
    const { Category } = await db();
    const bid = oid(u.businessId);
    const cats = await Category.find({ businessId: bid }).sort({ sort: 1, name: 1 }).lean();
    const i = cats.findIndex((c) => String(c._id) === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= cats.length) return;
    [cats[i], cats[j]] = [cats[j], cats[i]];
    await Category.bulkWrite(
      cats.map((c, sort) => ({ updateOne: { filter: { businessId: bid, _id: c._id }, update: { $set: { sort } } } })),
    );
    done();
  });
}

export async function deleteCategory(id: string): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("Category not found.");
    const { Category, Item } = await db();
    const bid = oid(u.businessId);
    if (await Item.exists({ businessId: bid, categoryId: oid(id), active: true })) {
      throw new UserError("Move or remove the items in this category first.");
    }
    const c = await Category.findOneAndDelete({ businessId: bid, _id: oid(id) }).lean();
    if (!c) throw new UserError("Category not found.");
    await Item.updateMany({ businessId: bid, categoryId: oid(id) }, { $set: { categoryId: null } });
    await audit(u.businessId, actor(u), "category.deleted", c.name);
    done();
  });
}

// ---------------- Add-on groups ----------------

export async function saveOptionGroup(_prev: ActionState, form: FormData): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    const id = idOrNull(form.get("id"));
    const name = str(form.get("name"), 40);
    const type: "single" | "multi" = form.get("type") === "multi" ? "multi" : "single";
    const required = form.get("required") === "on";
    const maxRaw = Number(str(form.get("max"), 3));
    const max = type === "multi" && Number.isInteger(maxRaw) && maxRaw >= 1 && maxRaw <= MAX_CHOICES ? maxRaw : null;
    if (name.length < 1) throw new UserError("Name the add-on group, e.g. Size or Milk.");

    const labels = form.getAll("choiceLabel").map((v) => str(v, 40));
    const prices = form.getAll("choicePrice");
    const choiceIds = form.getAll("choiceId").map((v) => str(v, 24));
    const choices: { _id?: ReturnType<typeof oid>; label: string; price: number }[] = [];
    labels.forEach((label, i) => {
      if (!label) return;
      const raw = str(prices[i] ?? "", 12);
      const price = raw === "" ? 0 : pesos(raw, 10_000);
      if (price === null) throw new UserError(`Check the price for "${label}".`);
      choices.push({ ...(isObjectId(choiceIds[i] ?? "") ? { _id: oid(choiceIds[i]) } : {}), label, price });
    });
    if (choices.length === 0) throw new UserError("Add at least one choice.");
    if (choices.length > MAX_CHOICES) throw new UserError(`Up to ${MAX_CHOICES} choices per group.`);
    if (new Set(choices.map((c) => c.label.toLowerCase())).size !== choices.length) throw new UserError("Two choices have the same name.");

    const { OptionGroup } = await db();
    const bid = oid(u.businessId);
    const doc = { name, type, required, max, choices };
    if (id) {
      const r = await OptionGroup.updateOne({ businessId: bid, _id: oid(id) }, { $set: doc });
      if (r.matchedCount !== 1) throw new UserError("Add-on group not found.");
    } else {
      if ((await OptionGroup.countDocuments({ businessId: bid })) >= MAX_GROUPS) throw new UserError(`Up to ${MAX_GROUPS} add-on groups.`);
      await OptionGroup.create({ businessId: bid, ...doc });
    }
    await audit(u.businessId, actor(u), id ? "addons.updated" : "addons.created", name, { choices: choices.length });
    done();
    return { ok: true, message: "Saved." };
  });
}

export async function deleteOptionGroup(id: string): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("Add-on group not found.");
    const { OptionGroup, Item } = await db();
    const bid = oid(u.businessId);
    const g = await OptionGroup.findOneAndDelete({ businessId: bid, _id: oid(id) }).lean();
    if (!g) throw new UserError("Add-on group not found.");
    await Item.updateMany({ businessId: bid, optionGroupIds: oid(id) }, { $pull: { optionGroupIds: oid(id) } });
    await audit(u.businessId, actor(u), "addons.deleted", g.name);
    done();
  });
}

// ---------------- Items ----------------

export async function saveItem(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const u = await requireActiveEditor();
    const id = idOrNull(form.get("id"));
    const name = str(form.get("name"), 60);
    const description = str(form.get("description"), 200);
    const price = pesos(form.get("price"));
    const categoryId = idOrNull(form.get("categoryId"));
    const swatchIn = str(form.get("swatch"), 7);
    const swatch = SWATCHES.includes(swatchIn) ? swatchIn : SWATCHES[0];
    const groupIds = [...new Set(form.getAll("optionGroupIds").map((v) => str(v, 24)).filter(isObjectId))].slice(0, 10);
    const photo = form.get("photo");
    const removePhoto = form.get("removePhoto") === "1";
    if (name.length < 1) throw new UserError("Enter the item name.");
    if (price === null) throw new UserError("Enter a price, like 120 or 89.50.");

    const { Item, Category, OptionGroup } = await db();
    const bid = oid(u.businessId);

    // Every referenced id must belong to THIS business.
    if (categoryId && !(await Category.exists({ businessId: bid, _id: oid(categoryId) }))) throw new UserError("Category not found.");
    if (groupIds.length && (await OptionGroup.countDocuments({ businessId: bid, _id: { $in: groupIds.map(oid) } })) !== groupIds.length) {
      throw new UserError("One of the add-on groups no longer exists. Reload the page.");
    }

    let existing: ItemDoc | null = null;
    if (id) {
      existing = await Item.findOne({ businessId: bid, _id: oid(id), active: true }).lean<ItemDoc>();
      if (!existing) throw new UserError("Item not found. It may have been removed.");
    } else {
      const limit = limitsFor(u.business.plan).items;
      if ((await Item.countDocuments({ businessId: bid, active: true })) >= limit) {
        throw new UserError(`Your ${limitsFor(u.business.plan).label} plan allows ${fmtLimit(limit)} items. Upgrade to add more.`);
      }
    }

    let image = existing?.image ?? { key: "", url: "" };
    const oldKey = image.key;
    if (photo instanceof File && photo.size > 0) image = await saveItemPhoto(u.businessId, photo);
    else if (removePhoto) image = { key: "", url: "" };

    const doc = {
      name,
      description,
      price,
      categoryId: categoryId ? oid(categoryId) : null,
      optionGroupIds: groupIds.map(oid),
      swatch,
      image,
    };
    if (existing) {
      await Item.updateOne({ businessId: bid, _id: existing._id }, { $set: doc });
      const changed = existing.price !== price ? { oldPrice: existing.price, newPrice: price } : {};
      await audit(u.businessId, actor(u), existing.price !== price ? "item.price_changed" : "item.updated", name, changed);
    } else {
      const sort = await Item.countDocuments({ businessId: bid, active: true });
      await Item.create({ businessId: bid, ...doc, sort });
      await audit(u.businessId, actor(u), "item.created", name, { price });
    }
    if (oldKey && oldKey !== image.key) await deletePhoto(oldKey);
    done();
    return { ok: true, message: existing ? "Saved." : `${name} added.` };
  });
  return res.error ? { ...res, fields: keep(form, ["name", "description", "price", "categoryId", "swatch"]) } : res;
}

export async function setItemAvailable(id: string, available: boolean): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("Item not found.");
    const { Item } = await db();
    const it = await Item.findOneAndUpdate(
      { businessId: oid(u.businessId), _id: oid(id), active: true },
      { $set: { available: !!available } },
    ).lean();
    if (!it) throw new UserError("Item not found.");
    await audit(u.businessId, actor(u), available ? "item.back_in_stock" : "item.sold_out", it.name);
    done();
  });
}

/** Removes an item from the menu. Kept in the database so old receipts still show its name. */
export async function archiveItem(id: string): Promise<ActionState> {
  return safeAction(async () => {
    const u = await requireActiveEditor();
    if (!isObjectId(id)) throw new UserError("Item not found.");
    const { Item } = await db();
    const it = await Item.findOneAndUpdate({ businessId: oid(u.businessId), _id: oid(id), active: true }, { $set: { active: false } }).lean();
    if (!it) throw new UserError("Item not found.");
    await audit(u.businessId, actor(u), "item.removed", it.name);
    done();
  });
}
