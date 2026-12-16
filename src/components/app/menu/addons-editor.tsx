"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import { ArrowLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteOptionGroup, saveOptionGroup } from "@/server/actions/menu";
import type { MenuOptionGroup } from "@/server/menu";
import { peso } from "@/lib/money";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";
import { Banner, EmptyState } from "@/components/app/ui/feedback";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { Segmented } from "@/components/app/ui/controls";

type Row = { key: string; id: string; label: string; price: string };
let n = 0;
const blank = (): Row => ({ key: `n${n++}`, id: "", label: "", price: "" });
const toInput = (c: number) => (c === 0 ? "" : c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2));

const PRESETS: { name: string; type: "single" | "multi"; required: boolean; rows: [string, string][] }[] = [
  { name: "Size", type: "single", required: true, rows: [["Regular", ""], ["Large", "20"]] },
  { name: "Temperature", type: "single", required: true, rows: [["Hot", ""], ["Iced", ""]] },
  { name: "Sugar level", type: "single", required: false, rows: [["100%", ""], ["75%", ""], ["50%", ""], ["25%", ""], ["No sugar", ""]] },
  { name: "Add-ons", type: "multi", required: false, rows: [["Extra shot", "30"], ["Oat milk", "35"]] },
];

function GroupSheet({ group, onClose, usedBy }: { group: MenuOptionGroup | "new"; onClose: () => void; usedBy: number }) {
  const g = group === "new" ? null : group;
  const [state, action] = useActionState(saveOptionGroup, {});
  const [name, setName] = useState(g?.name ?? "");
  const [type, setType] = useState<"single" | "multi">(g?.type ?? "single");
  const [required, setRequired] = useState(g?.required ?? false);
  const [rows, setRows] = useState<Row[]>(
    g ? g.choices.map((c) => ({ key: c.id, id: c.id, label: c.label, price: toInput(c.price) })) : [blank(), blank()],
  );
  const [confirmDel, setConfirmDel] = useState(false);
  const [delError, setDelError] = useState("");
  const [pending, start] = useTransition();

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  const set = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  return (
    <Sheet open onClose={onClose} title={g ? `Edit ${g.name}` : "New add-on group"} subtitle={g && usedBy > 0 ? `Used by ${usedBy} item${usedBy === 1 ? "" : "s"}` : undefined}>
      <form action={action} className="space-y-5">
        {g && <input type="hidden" name="id" value={g.id} />}
        <input type="hidden" name="type" value={type} />
        <FormMessage state={state} />

        {!g && (
          <div>
            <p className="text-[13px] text-muted">Start from a common one:</p>
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setName(p.name);
                    setType(p.type);
                    setRequired(p.required);
                    setRows(p.rows.map(([label, price]) => ({ ...blank(), label, price })));
                  }}
                  className="inline-flex h-11 shrink-0 items-center rounded-full border border-line px-4 text-[14px] font-medium hover:bg-mist"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <Field label="Group name" hint="What the cashier sees, e.g. Size, Milk, Sugar level.">
          <input name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} className={inputClass} />
        </Field>

        <div className="space-y-2">
          <p className="text-[14px] font-medium">Customer picks</p>
          <Segmented
            label="Customer picks"
            value={type}
            onChange={setType}
            options={[
              { value: "single", label: "Only one" },
              { value: "multi", label: "Any number" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="flex min-h-11 items-center gap-3 text-[15px]">
            <input type="checkbox" name="required" checked={required} onChange={(e) => setRequired(e.target.checked)} className="size-5 accent-[#0F7A65]" />
            Must choose before adding to order
          </label>
          {type === "multi" && (
            <label className="flex items-center gap-2 text-[14px]">
              Max
              <input name="max" data-kind="digits" inputMode="numeric" maxLength={2} defaultValue={g?.max ?? ""} placeholder="—" className="h-11 w-20 rounded-xl border border-line px-3 text-[16px]" />
            </label>
          )}
        </div>

        <fieldset>
          <legend className="text-[14px] font-medium">Choices</legend>
          <div className="mt-1 grid grid-cols-[1fr_110px_44px] gap-2 text-[12px] text-muted">
            <span>Name</span>
            <span>Adds ₱</span>
          </div>
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <li key={r.key} className="grid grid-cols-[1fr_110px_44px] items-center gap-2">
                <input type="hidden" name="choiceId" value={r.id} />
                <input name="choiceLabel" aria-label={`Choice ${i + 1} name`} value={r.label} onChange={(e) => set(r.key, { label: e.target.value })} maxLength={40} placeholder={i === 0 ? "Regular" : ""} className={`${inputClass} mt-0`} />
                <input name="choicePrice" aria-label={`Choice ${i + 1} extra price`} value={r.price} onChange={(e) => set(r.key, { price: e.target.value })} inputMode="decimal" placeholder="0" className={`${inputClass} tnum mt-0`} />
                <button type="button" aria-label={`Remove choice ${i + 1}`} disabled={rows.length <= 1} onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist disabled:opacity-30">
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          {rows.length < 20 && (
            <Button variant="quiet" className="mt-2" onClick={() => setRows((x) => [...x, blank()])}>
              <Plus className="size-4" aria-hidden /> Add choice
            </Button>
          )}
        </fieldset>

        {delError && <Banner status="danger" title={delError} />}
        <div className="sticky bottom-0 -mx-5 -mb-5 flex items-center gap-3 border-t border-line bg-paper px-5 py-4 sm:-mx-6 sm:px-6">
          {g && (
            <Button
              variant="quiet"
              className="text-danger"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  if (!confirmDel) return setConfirmDel(true);
                  const r = await deleteOptionGroup(g.id);
                  if (r.error) setDelError(r.error);
                  else onClose();
                })
              }
            >
              <Trash2 className="size-4" aria-hidden /> {confirmDel ? (usedBy ? `Remove from ${usedBy} items?` : "Tap again") : "Delete"}
            </Button>
          )}
          <SubmitButton className="ml-auto min-w-32">Save</SubmitButton>
        </div>
      </form>
    </Sheet>
  );
}

export function AddonsEditor({ groups, usage, canEdit }: { groups: MenuOptionGroup[]; usage: Record<string, number>; canEdit: boolean }) {
  const [open, setOpen] = useState<MenuOptionGroup | "new" | null>(null);
  const close = useCallback(() => setOpen(null), []);
  return (
    <div className="space-y-5">
      <Link href="/app/menu" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Menu
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Add-ons</h1>
          <p className="mt-1 text-[15px] text-muted">Sizes, milk, sugar level and extras. Make one group, use it on many items.</p>
        </div>
        {canEdit && (
          <Button onClick={() => setOpen("new")}>
            <Plus className="size-4" aria-hidden /> New group
          </Button>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="rounded-2xl border border-line bg-paper p-8">
          <EmptyState title="No add-ons yet" body="Most cafés start with Size and Sugar level." />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {groups.map((g) => (
            <li key={g.id} className="rounded-2xl border border-line bg-paper p-4">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[17px] font-semibold">{g.name}</p>
                  <p className="text-[13px] text-muted">
                    {g.type === "single" ? "Pick one" : g.max ? `Pick up to ${g.max}` : "Pick any"}
                    {g.required ? " · required" : " · optional"} · {usage[g.id] ?? 0} items
                  </p>
                </div>
                {canEdit && (
                  <button type="button" aria-label={`Edit ${g.name}`} onClick={() => setOpen(g)} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-mist hover:text-ink">
                    <Pencil className="size-4" />
                  </button>
                )}
              </div>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {g.choices.map((c) => (
                  <li key={c.id} className="rounded-full bg-mist px-3 py-1 text-[13px]">
                    {c.label}
                    {c.price > 0 && <span className="tnum text-muted"> +{peso(c.price, { decimals: c.price % 100 !== 0 })}</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {open && <GroupSheet key={open === "new" ? "new" : open.id} group={open} onClose={close} usedBy={open === "new" ? 0 : usage[open.id] ?? 0} />}
    </div>
  );
}
