"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, ExternalLink } from "lucide-react";
import { completeOnlineOrder, saveOnlineSettings, setOnlineStatus } from "@/server/actions/online";
import { nextStatuses, STATUS_LABEL } from "@/server/online-rules";
import type { OnlineStatus } from "@/server/models";
import { peso } from "@/lib/money";
import { Button } from "@/components/app/ui/button";
import { Banner, EmptyState, StatusBadge } from "@/components/app/ui/feedback";
import { Field, FormMessage, Panel, SubmitButton, inputClass } from "@/components/app/ui/form";
import { Segmented } from "@/components/app/ui/controls";

export type InboxOrder = {
  id: string; number: number; status: OnlineStatus; fulfilment: "pickup" | "delivery"; name: string; phone: string; address: string; landmark: string; note: string;
  payMethod: "cash" | "gcash" | "maya"; total: number; fee: number; placedAt: string; cancelReason: string;
  lines: { qty: number; name: string; choices: string[]; total: number }[];
};
type Settings = { enabled: boolean; accepting: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; note: string };

const pesoText = (c: number) => (c / 100).toString();
const when = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export function OnlineSettingsForm({ slug, origin, canOrder, canEdit, s }: { slug: string; origin: string; canOrder: boolean; canEdit: boolean; s: Settings }) {
  const [state, action] = useActionState(saveOnlineSettings, {});
  const [copied, setCopied] = useState(false);
  const url = `${origin.replace(/\/$/, "")}/m/${slug}`;
  const path = `/m/${slug}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}${path}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="space-y-6">
      <Panel title="Your public page" intro="Anyone with this link sees your menu. Put it on Facebook, Instagram, or a QR on your counter.">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-mist px-3.5 py-3 text-[14px]">{url}</code>
          <div className="flex gap-2">
            <Button type="button" variant="soft" onClick={copy}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}</Button>
            <a href={path} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-paper px-5 text-[15px] font-semibold"><ExternalLink className="size-4" /> Open</a>
          </div>
        </div>
      </Panel>
      {canOrder && (
        <Panel title="Ordering" intro="Customers order with just their name and number. No account needed.">
          <form action={action} className="space-y-4">
            <Toggle name="enabled" label="Take online orders" defaultChecked={s.enabled} />
            <Toggle name="accepting" label="Accepting orders right now" hint="Turn off when you're closed or too busy. The menu stays visible." defaultChecked={s.accepting} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Toggle name="pickup" label="Pickup" defaultChecked={s.pickup} />
              <Toggle name="delivery" label="Delivery" defaultChecked={s.delivery} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Delivery fee (₱)"><input name="deliveryFee" inputMode="decimal" data-kind="decimal" defaultValue={pesoText(s.deliveryFee)} className={inputClass} /></Field>
              <Field label="Minimum order (₱)"><input name="minOrder" inputMode="decimal" data-kind="decimal" defaultValue={pesoText(s.minOrder)} className={inputClass} /></Field>
            </div>
            <Field label="Message on your page" hint="Shown at the top. Hours, delivery areas, anything customers should know."><input name="note" maxLength={200} defaultValue={s.note} className={inputClass} /></Field>
            <FormMessage state={state} />
            {canEdit && <SubmitButton>Save</SubmitButton>}
          </form>
        </Panel>
      )}
    </div>
  );
}

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked: boolean }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-line px-4 py-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-5 shrink-0 accent-[#0F7A65]" />
      <span><span className="block text-[15px] font-medium">{label}</span>{hint && <span className="block text-[13px] text-muted">{hint}</span>}</span>
    </label>
  );
}

const tone = (s: OnlineStatus) => (s === "new" ? "warning" : s === "completed" ? "success" : s === "cancelled" ? "danger" : "info") as "warning" | "success" | "danger" | "info";

/** Two short beeps. Browsers only allow sound after the person has touched the page once, so this quietly does nothing before that. */
function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
    window.setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch { /* no sound available */ }
}

type Drawer = { value: string; label: string };

export function OrderInbox({ open, recent, canEdit, drawers }: { open: InboxOrder[]; recent: InboxOrder[]; canEdit: boolean; drawers: Drawer[] }) {
  const router = useRouter();
  // A brand-new order (not one already seen) beeps and shows in the tab title, so it's noticed on a counter tablet.
  const seen = useRef<Set<string> | null>(null);
  const fresh = open.filter((o) => o.status === "new").length;
  useEffect(() => {
    const ids = new Set(open.map((o) => o.id));
    if (seen.current && open.some((o) => o.status === "new" && !seen.current!.has(o.id))) beep();
    seen.current = ids;
  }, [open]);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = fresh > 0 ? `(${fresh}) ${base}` : base;
    return () => { document.title = base; };
  }, [fresh]);
  // Fresh orders without a reload: re-read the server every 20 s while the tab is visible.
  useEffect(() => {
    const t = window.setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 20_000);
    return () => window.clearInterval(t);
  }, [router]);
  return (
    <div className="space-y-6">
      <Panel title={`Open orders${open.length ? ` (${open.length})` : ""}`} intro="Updates by itself every few seconds.">
        {open.length === 0 ? <EmptyState title="No open orders" body="New orders from your page show up here." /> : <ul className="space-y-4">{open.map((o) => <OrderCard key={o.id} o={o} canEdit={canEdit} drawers={drawers} />)}</ul>}
      </Panel>
      {recent.length > 0 && (
        <Panel title="Recently finished">
          <ul className="space-y-3">{recent.map((o) => <OrderCard key={o.id} o={o} canEdit={false} compact />)}</ul>
        </Panel>
      )}
    </div>
  );
}

function OrderCard({ o, canEdit, compact, drawers = [] }: { o: InboxOrder; canEdit: boolean; compact?: boolean; drawers?: Drawer[] }) {
  const [drawer, setDrawer] = useState("");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const [method, setMethod] = useState<"cash" | "gcash" | "maya">(o.payMethod);
  const [ref, setRef] = useState("");
  const next = canEdit ? nextStatuses(o.status, o.fulfilment) : [];
  const advance = next.find((n) => n !== "cancelled" && n !== "completed");
  const canComplete = next.includes("completed");
  const canCancel = next.includes("cancelled");

  const run = (fn: () => Promise<{ error?: string }>) => start(async () => { setError(""); const r = await fn(); if (r.error) setError(r.error); else router.refresh(); });
  const advLabel: Partial<Record<OnlineStatus, string>> = { accepted: "Accept", ready: o.fulfilment === "pickup" ? "Mark ready for pickup" : "Mark ready", out_for_delivery: "Out for delivery" };

  return (
    <li className="rounded-2xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-[18px] font-semibold">#{o.number}</span>
        <StatusBadge status={tone(o.status)}>{STATUS_LABEL[o.status]}</StatusBadge>
        <span className="text-[13px] text-muted">{o.fulfilment === "delivery" ? "Delivery" : "Pickup"} · {when(o.placedAt)}</span>
        <span className="tnum ml-auto text-[17px] font-semibold">{peso(o.total)}</span>
      </div>
      <p className="mt-2 text-[15px] font-medium">{o.name} · <a className="text-pandan-700" href={`tel:${o.phone}`}>{o.phone}</a></p>
      {o.fulfilment === "delivery" && <p className="text-[14px] text-muted">{o.address}{o.landmark && ` (${o.landmark})`}</p>}
      {o.note && <p className="mt-1 text-[14px]">“{o.note}”</p>}
      {!compact && (
        <ul className="mt-3 space-y-1 text-[14px]">
          {o.lines.map((l, i) => <li key={i}>{l.qty} × {l.name}{l.choices.length > 0 && <span className="text-muted"> — {l.choices.join(", ")}</span>}</li>)}
          {o.fee > 0 && <li className="text-muted">Delivery fee {peso(o.fee)}</li>}
        </ul>
      )}
      {o.status === "cancelled" && o.cancelReason && <p className="mt-2 text-[13px] text-muted">Reason: {o.cancelReason}</p>}
      <p className="mt-2 text-[13px] text-muted">Pays by {o.payMethod === "cash" ? "cash" : o.payMethod === "gcash" ? "GCash" : "Maya"}</p>
      {error && <div className="mt-3"><Banner status="danger" title={error} /></div>}
      {(advance || canComplete || canCancel) && !paying && (
        <div className="mt-4 flex flex-wrap gap-2">
          {advance && <Button disabled={pending} onClick={() => run(() => setOnlineStatus(o.id, advance))}>{advLabel[advance] ?? STATUS_LABEL[advance]}</Button>}
          {canComplete && <Button disabled={pending} onClick={() => setPaying(true)}>Paid & done</Button>}
          {canCancel && <Button variant="soft" disabled={pending} onClick={() => { const r = window.prompt("Why are you cancelling? (the customer will see this)", "Sold out"); if (r !== null) run(() => setOnlineStatus(o.id, "cancelled", r)); }}>Cancel order</Button>}
        </div>
      )}
      {paying && (
        <div className="mt-4 space-y-3 rounded-xl bg-mist p-4">
          <p className="text-[14px] font-medium">How did they pay? This records a sale in the open shift.</p>
          {drawers.length > 1 && (
            <Field label="Which drawer took the money?">
              <select value={drawer} onChange={(e) => setDrawer(e.target.value)} className={inputClass}>
                <option value="">Choose a register</option>
                {drawers.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </Field>
          )}
          <Segmented label="Payment" value={method} onChange={setMethod} options={[{ value: "cash", label: "Cash" }, { value: "gcash", label: "GCash" }, { value: "maya", label: "Maya" }]} />
          {method !== "cash" && <Field label="Reference number"><input value={ref} onChange={(e) => setRef(e.target.value)} inputMode="numeric" placeholder="6 to 13 digits" className={inputClass} /></Field>}
          <div className="flex gap-2">
            <Button disabled={pending} onClick={() => run(() => completeOnlineOrder(o.id, method, ref, drawer))}>Record {peso(o.total)}</Button>
            <Button variant="soft" onClick={() => setPaying(false)}>Back</Button>
          </div>
        </div>
      )}
    </li>
  );
}
