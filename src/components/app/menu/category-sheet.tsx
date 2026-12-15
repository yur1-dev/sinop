"use client";

import { useActionState, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { deleteCategory, moveCategory, saveCategory } from "@/server/actions/menu";
import type { MenuData } from "@/server/menu";
import { Sheet } from "@/components/app/ui/sheet";
import { FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { Banner } from "@/components/app/ui/feedback";

function RenameRow({ id, name, onDone }: { id: string; name: string; onDone: () => void }) {
  const [state, action] = useActionState(async (p: Parameters<typeof saveCategory>[0], f: FormData) => {
    const r = await saveCategory(p, f);
    if (r.ok) onDone();
    return r;
  }, {});
  return (
    <form action={action} className="flex flex-1 flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`cat-${id}`}>Category name</label>
      <input id={`cat-${id}`} name="name" defaultValue={name} required maxLength={40} autoFocus className={`${inputClass} mt-0 h-11 min-w-0 flex-1`} />
      <SubmitButton size="md">Save</SubmitButton>
      {state.error && <p className="w-full text-[13px] text-danger">{state.error}</p>}
    </form>
  );
}

export function CategorySheet({ open, onClose, menu }: { open: boolean; onClose: () => void; menu: MenuData }) {
  const [state, action] = useActionState(saveCategory, {});
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      const r = await fn();
      setError(r.error ?? "");
    });

  const counts = new Map<string, number>();
  for (const i of menu.items) if (i.categoryId) counts.set(i.categoryId, (counts.get(i.categoryId) ?? 0) + 1);

  return (
    <Sheet open={open} onClose={onClose} title="Categories" subtitle="The tabs on your register, in this order.">
      <form action={action} className="flex gap-2">
        <label className="sr-only" htmlFor="new-cat">New category</label>
        <input id="new-cat" key={state.message} name="name" required maxLength={40} placeholder="e.g. Coffee, Pastries" className={`${inputClass} mt-0 min-w-0 flex-1`} />
        <SubmitButton size="lg">Add</SubmitButton>
      </form>
      <div className="mt-3 space-y-2">
        <FormMessage state={state} />
        {error && <Banner status="danger" title={error} />}
      </div>

      <ul className="mt-4 divide-y divide-line" aria-busy={pending}>
        {menu.categories.map((c, i) => (
          <li key={c.id} className="flex min-h-14 items-center gap-1 py-2">
            {editing === c.id ? (
              <RenameRow id={c.id} name={c.name} onDone={() => setEditing(null)} />
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{c.name}</p>
                  <p className="text-[12px] text-muted">{counts.get(c.id) ?? 0} items</p>
                </div>
                <button type="button" aria-label={`Move ${c.name} up`} disabled={i === 0 || pending} onClick={() => run(() => moveCategory(c.id, "up"))} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist disabled:opacity-30">
                  <ArrowUp className="size-4" />
                </button>
                <button type="button" aria-label={`Move ${c.name} down`} disabled={i === menu.categories.length - 1 || pending} onClick={() => run(() => moveCategory(c.id, "down"))} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist disabled:opacity-30">
                  <ArrowDown className="size-4" />
                </button>
                <button type="button" aria-label={`Rename ${c.name}`} onClick={() => setEditing(c.id)} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist">
                  <Pencil className="size-4" />
                </button>
                <button type="button" aria-label={`Delete ${c.name}`} disabled={pending} onClick={() => run(() => deleteCategory(c.id))} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-danger">
                  <Trash2 className="size-4" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
