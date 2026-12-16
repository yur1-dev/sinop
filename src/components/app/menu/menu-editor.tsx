"use client";

import Link from "next/link";
import { useCallback, useMemo, useOptimistic, useState, useTransition } from "react";
import { ListPlus, Pencil, Plus, Search, SlidersHorizontal } from "lucide-react";
import { setItemAvailable } from "@/server/actions/menu";
import type { MenuData, MenuItemData } from "@/server/menu";
import { peso } from "@/lib/money";
import { Button, buttonClass } from "@/components/app/ui/button";
import { Banner, EmptyState } from "@/components/app/ui/feedback";
import { Switch } from "@/components/app/ui/switch";
import { ItemSheet } from "./item-sheet";
import { CategorySheet } from "./category-sheet";
import { ItemThumb } from "./item-thumb";

type Props = { menu: MenuData; itemLimit: number | null; planLabel: string; canEdit: boolean };

export function MenuEditor({ menu, itemLimit, planLabel, canEdit }: Props) {
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<MenuItemData | "new" | null>(null);
  const [catsOpen, setCatsOpen] = useState(false);
  const [error, setError] = useState("");
  const [, start] = useTransition();
  const [items, setOptimistic] = useOptimistic(menu.items, (cur, p: { id: string; available: boolean }) =>
    cur.map((i) => (i.id === p.id ? { ...i, available: p.available } : i)),
  );

  const atLimit = itemLimit !== null && menu.items.length >= itemLimit;
  const catName = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.name])), [menu.categories]);
  const groupName = useMemo(() => new Map(menu.groups.map((g) => [g.id, g.name])), [menu.groups]);
  const shown = items.filter(
    (i) =>
      (cat === "all" || (cat === "none" ? !i.categoryId : i.categoryId === cat)) &&
      (!q || i.name.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const soldOut = items.filter((i) => !i.available).length;
  const hasUncategorized = items.some((i) => !i.categoryId);
  const close = useCallback(() => setEditing(null), []);
  const closeCats = useCallback(() => setCatsOpen(false), []);

  function toggle(i: MenuItemData, available: boolean) {
    start(async () => {
      setOptimistic({ id: i.id, available });
      const r = await setItemAvailable(i.id, available);
      setError(r.error ?? "");
    });
  }

  const chip = (on: boolean) =>
    `inline-flex h-11 shrink-0 items-center rounded-full px-4 text-[14px] font-semibold transition ${on ? "bg-ink text-on-ink" : "border border-line bg-paper text-ink-2 hover:bg-mist"}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Menu</h1>
          <p className="mt-1 text-[15px] text-muted">
            <span className="tnum">{menu.items.length}</span>
            {itemLimit !== null && <> of {itemLimit}</>} {menu.items.length === 1 && itemLimit === null ? "item" : "items"}{itemLimit !== null && ` on ${planLabel}`}
            {soldOut > 0 && <> · <span className="font-semibold text-[#8a5a0f]">{soldOut} sold out</span></>}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Link href="/app/menu/add-ons" className={buttonClass("ghost", "md")}>
              <SlidersHorizontal className="size-4" aria-hidden /> Add-ons
            </Link>
            <Button variant="ghost" onClick={() => setCatsOpen(true)}>
              <ListPlus className="size-4" aria-hidden /> Categories
            </Button>
            <Button onClick={() => setEditing("new")} disabled={atLimit}>
              <Plus className="size-4" aria-hidden /> Add item
            </Button>
          </div>
        )}
      </div>

      {atLimit && canEdit && (
        <Banner status="info" title={`You've used all ${itemLimit} items on ${planLabel}.`}>
          Remove an item or upgrade to Growth for unlimited items.
        </Banner>
      )}
      {error && <Banner status="danger" title={error} />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar -mx-4 flex min-w-0 flex-1 gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <button type="button" onClick={() => setCat("all")} className={chip(cat === "all")}>All</button>
          {menu.categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)} className={chip(cat === c.id)}>
              {c.name}
            </button>
          ))}
          {hasUncategorized && menu.categories.length > 0 && (
            <button type="button" onClick={() => setCat("none")} className={chip(cat === "none")}>No category</button>
          )}
        </div>
        <label className="relative sm:w-64">
          <span className="sr-only">Search items</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="h-11 w-full rounded-full border border-line bg-paper pl-10 pr-4 text-[16px] outline-none focus:border-pandan-600" />
        </label>
      </div>

      {menu.items.length === 0 ? (
        <div className="rounded-2xl border border-line bg-paper p-8">
          <EmptyState
            title="Your menu is empty"
            body="Start with categories like Coffee or Pastries, then add your items. A photo of your menu board is enough to work from."
          />
          {canEdit && (
            <div className="mt-6 flex justify-center gap-2">
              <Button variant="ghost" onClick={() => setCatsOpen(true)}>Add categories</Button>
              <Button onClick={() => setEditing("new")}>Add first item</Button>
            </div>
          )}
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-line bg-paper p-8 text-center text-[15px] text-muted">No items match.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((i) => (
            <li key={i.id} className={`flex items-center gap-3 rounded-2xl border border-line bg-paper p-3 transition ${i.available ? "" : "bg-mist/60"}`}>
              <ItemThumb url={i.imageUrl} swatch={i.swatch} name={i.name} className={`size-16 shrink-0 rounded-xl ${i.available ? "" : "grayscale opacity-60"}`} />
              <div className="min-w-0 flex-1">
                <p className={`truncate text-[15px] font-semibold ${i.available ? "" : "text-muted"}`}>{i.name}</p>
                <p className="tnum text-[14px] text-ink-2">{peso(i.price)}</p>
                <p className="truncate text-[12px] text-muted">
                  {i.available ? (i.categoryId ? catName.get(i.categoryId) : "No category") : "Sold out"}
                  {i.optionGroupIds.length > 0 && ` · ${i.optionGroupIds.map((g) => groupName.get(g)).filter(Boolean).join(", ")}`}
                </p>
              </div>
              {canEdit && (
                <>
                  <Switch checked={i.available} onChange={(v) => toggle(i, v)} label={`${i.name} available`} />
                  <button type="button" aria-label={`Edit ${i.name}`} onClick={() => setEditing(i)} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted transition hover:bg-mist hover:text-ink">
                    <Pencil className="size-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {canEdit && <p className="text-[13px] text-muted">The switch marks an item sold out for now. It stays on your menu, greyed out on the register.</p>}

      {editing && (
        <ItemSheet
          key={editing === "new" ? "new" : editing.id}
          open
          onClose={close}
          item={editing === "new" ? null : editing}
          menu={menu}
          defaultCategoryId={cat !== "all" && cat !== "none" ? cat : null}
        />
      )}
      <CategorySheet open={catsOpen} onClose={closeCats} menu={menu} />
    </div>
  );
}
