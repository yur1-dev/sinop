"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { CartLine, MenuItem, OptionChoice, OptionGroup } from "@/types/pos";
import type { MenuData } from "@/server/menu";
import { placeOnlineOrder } from "@/server/actions/online";
import { lineTotal, peso } from "@/lib/money";
import { ItemThumb } from "@/components/app/menu/item-thumb";
import { MenuBoard } from "@/components/app/pos/menu-board";
import { ModifierSheet } from "@/components/app/pos/modifier-sheet";
import { Sheet } from "@/components/app/ui/sheet";
import { Button } from "@/components/app/ui/button";
import { Banner } from "@/components/app/ui/feedback";
import { inputClass } from "@/components/app/ui/form";
import { PhoneField } from "@/components/app/ui/phone-field";
import { QtyStepper, Segmented } from "@/components/app/ui/controls";

type Shop = { slug: string; name: string; canOrder: boolean; accepting: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number };
const OTHER = "Other";

/** The public menu. View-only unless the shop can take orders; then a cart and checkout. */
export function ShopMenu({ shop, menu }: { shop: Shop; menu: MenuData }) {
  const router = useRouter();
  const canBuy = shop.canOrder && shop.accepting;

  const catName = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.name])), [menu.categories]);
  const items = useMemo<MenuItem[]>(
    () => menu.items.map((i) => ({ id: i.id, name: i.name, category: (i.categoryId && catName.get(i.categoryId)) || OTHER, price: i.price, swatch: i.swatch, imageUrl: i.imageUrl || undefined, available: i.available, optionGroups: i.optionGroupIds, description: i.description }) as MenuItem & { description: string }),
    [menu.items, catName],
  );
  const groups = useMemo<Record<string, OptionGroup>>(
    () => Object.fromEntries(menu.groups.map((g) => [g.id, { id: g.id, name: g.name, type: g.type, required: g.required, max: g.max ?? undefined, choices: g.choices }])),
    [menu.groups],
  );
  const cats = useMemo(() => {
    const names = menu.categories.filter((c) => items.some((i) => i.category === c.name)).map((c) => c.name);
    if (items.some((i) => i.category === OTHER)) names.push(OTHER);
    return names;
  }, [menu.categories, items]);

  const [lines, setLines] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  const add = useCallback((item: MenuItem, choices: OptionChoice[], qty: number) => {
    const key = `${item.id}:${choices.map((c) => c.id).sort().join(",")}`;
    setLines((ls) => {
      const found = ls.find((l) => l.key === key);
      return found ? ls.map((l) => (l.key === key ? { ...l, qty: Math.min(50, l.qty + qty) } : l)) : [...ls, { key, item, qty, choices }];
    });
    setPicking(null);
  }, []);
  const select = (item: MenuItem) => (item.optionGroups?.some((id) => groups[id]) ? setPicking(item) : add(item, [], 1));
  const setQty = (key: string, qty: number) => setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty: Math.min(50, qty) } : l))));

  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + lineTotal(l), 0);
  const sections = useMemo(() => cats.map((name) => ({ name, items: items.filter((i) => i.category === name) })), [cats, items]);
  const countFor = (id: string) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0);

  return (
    <>
      {items.length === 0 ? (
        <p className="px-4 py-16 text-center text-[15px] text-muted sm:px-6">The menu is being set up. Please check back soon.</p>
      ) : (
        <MenuBoard
          sections={sections}
          tabsClass="top-0"
          headingClass="scroll-mt-[-32px]"
          gridClass="grid-cols-1 md:grid-cols-2"
          render={(i) => {
            const sold = !i.available;
            const desc = (i as MenuItem & { description?: string }).description;
            const inCart = countFor(i.id);
            return (
              <button
                type="button"
                disabled={!canBuy || sold}
                onClick={() => select(i)}
                className={`flex h-full w-full gap-3 rounded-3xl border bg-paper p-3 text-left transition ${inCart ? "border-pandan-600 ring-2 ring-pandan-600/20" : "border-line"} ${canBuy && !sold ? "active:scale-[0.98]" : "cursor-default"} ${sold ? "opacity-60" : ""}`}
              >
                <span className="flex min-w-0 flex-1 flex-col py-1">
                  <span className="line-clamp-2 text-[16px] font-semibold leading-snug">{i.name}</span>
                  {desc && <span className="mt-1 line-clamp-2 text-[13px] text-muted">{desc}</span>}
                  <span className="tnum mt-auto pt-2 text-[16px] font-semibold text-pandan-700">{peso(i.price, { decimals: i.price % 100 !== 0 })}</span>
                  {sold && <span className="text-[12px] font-semibold text-muted">Sold out</span>}
                </span>
                <span className="relative size-[104px] shrink-0">
                  <ItemThumb url={i.imageUrl ?? ""} swatch={i.swatch} name={i.name} className="size-full rounded-2xl" />
                  {canBuy && !sold && (
                    <span key={inCart} className={`tnum absolute bottom-1.5 right-1.5 inline-flex size-9 items-center justify-center rounded-full text-[14px] font-bold shadow-lg ${inCart ? "animate-[pop_260ms_ease-out] bg-pandan-600 text-white" : "bg-paper text-pandan-700"}`} aria-hidden>
                      {inCart || <Plus className="size-5" strokeWidth={2.75} />}
                    </span>
                  )}
                </span>
              </button>
            );
          }}
        />
      )}

      {canBuy && count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 animate-[rise_240ms_ease-out] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setCartOpen(true)} className="mx-auto flex h-16 w-full max-w-3xl items-center gap-3 rounded-full bg-pandan-600 pl-3 pr-6 text-white shadow-[0_18px_40px_-14px_rgba(14,17,22,0.55)]">
            <span key={count} className="tnum inline-flex size-10 shrink-0 animate-[pop_260ms_ease-out] items-center justify-center rounded-full bg-white text-[16px] font-bold text-pandan-700">{count}</span>
            <span className="min-w-0 flex-1 text-left text-[16px] font-semibold">View order</span>
            <span className="tnum text-[18px] font-semibold">{peso(subtotal)}</span>
          </button>
        </div>
      )}

      <ModifierSheet item={picking} onClose={() => setPicking(null)} onAdd={add} groups={groups} />
      <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title="Your order" subtitle={shop.name}>
        {cartOpen && <Checkout shop={shop} lines={lines} subtotal={subtotal} onQty={setQty} onDone={(token) => router.push(`/m/${shop.slug}/order/${token}`)} />}
      </Sheet>
    </>
  );
}

function Checkout({ shop, lines, subtotal, onQty, onDone }: { shop: Shop; lines: CartLine[]; subtotal: number; onQty: (key: string, q: number) => void; onDone: (token: string) => void }) {
  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">(shop.pickup ? "pickup" : "delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [note, setNote] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "gcash" | "maya">("cash");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const fee = fulfilment === "delivery" ? shop.deliveryFee : 0;
  const below = subtotal < shop.minOrder;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await placeOnlineOrder({
        slug: shop.slug,
        fulfilment,
        payMethod,
        website,
        customer: { name, phone, address, landmark, note },
        lines: lines.map((l) => ({ itemId: l.item.id, qty: l.qty, choiceIds: l.choices.map((c) => c.id) })),
      });
      if (res.ok) onDone(res.token);
      else setError(res.error);
    } catch {
      setError("Couldn't send the order. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (lines.length === 0) return <p className="py-8 text-center text-[15px] text-muted">Your order is empty.</p>;

  return (
    <form onSubmit={submit} className="space-y-5">
      <ul className="divide-y divide-line">
        {lines.map((l) => (
          <li key={l.key} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{l.item.name}</p>
              {l.choices.length > 0 && <p className="truncate text-[13px] text-muted">{l.choices.map((c) => c.label).join(", ")}</p>}
              <p className="tnum text-[14px] text-muted">{peso(lineTotal(l))}</p>
            </div>
            <QtyStepper value={l.qty} onChange={(v) => onQty(l.key, v)} label={l.item.name} />
          </li>
        ))}
      </ul>

      {shop.pickup && shop.delivery && (
        <Segmented label="Pickup or delivery" value={fulfilment} onChange={setFulfilment} options={[{ value: "pickup", label: "Pickup" }, { value: "delivery", label: "Delivery" }]} />
      )}

      <div className="space-y-3">
        <label className="block text-[14px] font-medium">
          Your name
          <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} autoComplete="name" className={inputClass} />
        </label>
        <label className="block text-[14px] font-medium">
          Mobile number
          <PhoneField onValueChange={setPhone} required />
        </label>
        {fulfilment === "delivery" && (
          <>
            <label className="block text-[14px] font-medium">
              Complete address
              <textarea value={address} onChange={(e) => setAddress(e.target.value)} required minLength={8} maxLength={200} rows={2} autoComplete="street-address" className={`${inputClass} h-auto py-3`} />
            </label>
            <label className="block text-[14px] font-medium">
              Landmark (optional)
              <input value={landmark} onChange={(e) => setLandmark(e.target.value)} maxLength={80} className={inputClass} />
            </label>
          </>
        )}
        <label className="block text-[14px] font-medium">
          Note for the shop (optional)
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={inputClass} />
        </label>
        {/* Honeypot: hidden from people, tempting to bots. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Leave this empty
            <input name="hp_extra" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </label>
        </div>
      </div>

      <div>
        <p className="text-[14px] font-medium">How will you pay? <span className="font-normal text-muted">(on {fulfilment === "delivery" ? "delivery" : "pickup"})</span></p>
        <Segmented label="Payment" value={payMethod} onChange={setPayMethod} options={[{ value: "cash", label: "Cash" }, { value: "gcash", label: "GCash" }, { value: "maya", label: "Maya" }]} />
      </div>

      <dl className="space-y-1 rounded-2xl bg-mist p-4 text-[15px]">
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tnum">{peso(subtotal)}</dd></div>
        {fulfilment === "delivery" && <div className="flex justify-between"><dt className="text-muted">Delivery fee</dt><dd className="tnum">{peso(fee)}</dd></div>}
        <div className="flex justify-between text-[18px] font-semibold"><dt>Total</dt><dd className="tnum">{peso(subtotal + fee)}</dd></div>
      </dl>

      {below && <Banner status="warning" title={`Minimum order is ${peso(shop.minOrder)}`}>Add a little more to place your order.</Banner>}
      {error && <Banner status="danger" title={error} />}
      <Button type="submit" size="lg" disabled={busy || below} className="w-full">
        {busy ? "Sending…" : `Place order · ${peso(subtotal + fee)}`}
      </Button>
      <p className="text-center text-[12px] text-muted">You&apos;ll get a page to follow your order. No payment is taken online.</p>
    </form>
  );
}
