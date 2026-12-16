"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { addStockItem, archiveStockItem, moveStock, saveRecipe, updateStockItem } from "@/server/actions/inventory";
import type { StockRow } from "@/server/inventory";
import { Button } from "@/components/app/ui/button";
import { Banner, EmptyState, StatusBadge } from "@/components/app/ui/feedback";
import { Field, FormMessage, Panel, Select, SubmitButton, inputClass } from "@/components/app/ui/form";

export type RecipeItem = { id: string; name: string; recipe: { stockId: string; qty: number }[] };
const q2 = (n: number) => String(Math.round(n * 100) / 100);

export function StockManager({ stock, items, canEdit }: { stock: StockRow[]; items: RecipeItem[]; canEdit: boolean }) {
  const low = stock.filter((s) => s.low);
  return (
    <div className="space-y-6">
      {low.length > 0 && (
        <Banner status="warning" title={`Running low: ${low.map((s) => s.name).join(", ")}`}>Restock these soon.</Banner>
      )}
      {canEdit && <AddStock />}
      <Panel title="On hand">
        {stock.length === 0 ? (
          <EmptyState title="No stock yet" body="Add what you track: coffee beans, milk, cups, or a product you resell." />
        ) : (
          <ul className="divide-y divide-line">{stock.map((s) => <StockRowView key={s.id} s={s} canEdit={canEdit} />)}</ul>
        )}
      </Panel>
      {stock.length > 0 && (
        <Panel title="What each item uses" intro="Say how much of each stock item one sale uses. Items you leave empty aren't tracked.">
          <ul className="divide-y divide-line">{items.map((i) => <RecipeEditor key={i.id} item={i} stock={stock} canEdit={canEdit} />)}</ul>
        </Panel>
      )}
    </div>
  );
}

function AddStock() {
  const [state, action] = useActionState(addStockItem, {});
  return (
    <Panel title="Add stock item">
      <form action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Name"><input name="name" required maxLength={60} defaultValue={state.fields?.name} className={inputClass} placeholder="Milk" /></Field>
        <Field label="Unit">
          <Select name="unit" defaultValue="pcs">{["pcs", "g", "kg", "ml", "L"].map((u) => <option key={u}>{u}</option>)}</Select>
        </Field>
        <Field label="On hand now"><input name="qty" inputMode="decimal" data-kind="decimal" defaultValue="0" className={inputClass} /></Field>
        <Field label="Warn me at"><input name="lowAt" inputMode="decimal" data-kind="decimal" defaultValue="0" className={inputClass} /></Field>
        <SubmitButton><Plus className="size-4" /> Add</SubmitButton>
        <div className="sm:col-span-2 lg:col-span-5"><FormMessage state={state} /></div>
      </form>
    </Panel>
  );
}

function StockRowView({ s, canEdit }: { s: StockRow; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [mode, setMode] = useState<"" | "restock" | "waste" | "count" | "edit">("");
  const [val, setVal] = useState("");
  const [name, setName] = useState(s.name);
  const [error, setError] = useState("");
  const run = (fn: () => Promise<{ error?: string }>) => start(async () => { setError(""); const r = await fn(); if (r.error) setError(r.error); else { setMode(""); setVal(""); router.refresh(); } });
  const submit = () => {
    if (mode === "edit") return run(() => updateStockItem(s.id, name, Number(val || s.lowAt)));
    if (mode) return run(() => moveStock(s.id, mode, Number(val)));
  };
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="min-w-0 flex-1 text-[15px] font-medium">{s.name}</span>
        {s.low && <StatusBadge status="warning">Low</StatusBadge>}
        <span className={`tnum text-[17px] font-semibold ${s.qty < 0 ? "text-danger" : ""}`}>{q2(s.qty)} <span className="text-[13px] font-normal text-muted">{s.unit}</span></span>
      </div>
      {s.qty < 0 && <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted"><AlertTriangle className="size-4 shrink-0" aria-hidden /> Below zero: more was sold than you counted in. Do a count.</p>}
      {canEdit && mode === "" && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => setMode("restock")}>Restock</Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("count")}>Count</Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("waste")}>Waste</Button>
          <Button size="sm" variant="ghost" onClick={() => { setMode("edit"); setVal(String(s.lowAt)); }}>Edit</Button>
        </div>
      )}
      {mode !== "" && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          {mode === "edit" && <label className="text-[13px] font-medium">Name<input value={name} onChange={(e) => setName(e.target.value)} className={`${inputClass} w-48`} /></label>}
          <label className="text-[13px] font-medium">
            {mode === "restock" ? `Add (${s.unit})` : mode === "waste" ? `Remove (${s.unit})` : mode === "count" ? `Counted now (${s.unit})` : "Warn me at"}
            <input value={val} onChange={(e) => setVal(e.target.value)} inputMode="decimal" data-kind="decimal" className={`${inputClass} w-32`} autoFocus />
          </label>
          <Button disabled={pending || val === ""} onClick={submit}>Save</Button>
          <Button variant="ghost" onClick={() => { setMode(""); setVal(""); setError(""); }}>Cancel</Button>
          {mode === "edit" && <Button variant="danger" disabled={pending} onClick={() => { if (window.confirm(`Remove ${s.name} from stock and from every recipe?`)) run(() => archiveStockItem(s.id)); }}><Trash2 className="size-4" /> Remove</Button>}
        </div>
      )}
      {error && <div className="mt-2"><Banner status="danger" title={error} /></div>}
    </li>
  );
}

function RecipeEditor({ item, stock, canEdit }: { item: RecipeItem; stock: StockRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(item.recipe.map((r) => ({ stockId: r.stockId, qty: String(r.qty) })));
  const [error, setError] = useState("");
  const byId = new Map(stock.map((s) => [s.id, s]));
  const used = item.recipe.filter((r) => byId.has(r.stockId));
  const save = () =>
    start(async () => {
      setError("");
      const r = await saveRecipe(item.id, rows.filter((x) => x.stockId).map((x) => ({ stockId: x.stockId, qty: Number(x.qty) })));
      if (r.error) setError(r.error);
      else { setOpen(false); router.refresh(); }
    });
  return (
    <li className="py-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-11 w-full items-center gap-3 text-left">
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{item.name}</span>
        <span className="text-[13px] text-muted">{used.length ? used.map((r) => `${q2(r.qty)} ${byId.get(r.stockId)!.unit} ${byId.get(r.stockId)!.name}`).join(" · ") : "Not tracked"}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-2">
              <Select inline wrapperClassName="min-w-0 flex-1" value={r.stockId} onValueChange={(v) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, stockId: v } : x)))} aria-label="Stock item">
                <option value="">Choose…</option>
                {stock.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.unit})</option>)}
              </Select>
              <input value={r.qty} onChange={(e) => setRows((rs) => rs.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} inputMode="decimal" data-kind="decimal" aria-label="Amount used" className={`${inputClass} mt-0 w-24`} />
              <button type="button" aria-label="Remove line" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist"><Trash2 className="size-4" /></button>
            </div>
          ))}
          {error && <Banner status="danger" title={error} />}
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setRows((rs) => [...rs, { stockId: stock[0]?.id ?? "", qty: "1" }])}><Plus className="size-4" /> Add ingredient</Button>
            {canEdit && <Button disabled={pending} onClick={save}>Save</Button>}
          </div>
        </div>
      )}
    </li>
  );
}
