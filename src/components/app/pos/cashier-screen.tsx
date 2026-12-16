"use client";

import { useCallback, useMemo, useState } from "react";
import { Search, ShoppingBag } from "lucide-react";
import type { CartLine, DiscountKind, MenuItem, OptionChoice, OrderType } from "@/types/pos";
import { CATEGORIES, MENU } from "@/lib/demo-data";
import { computeTotals, peso } from "@/lib/money";
import { AppShell } from "@/components/app/app-shell";
import { Chip } from "@/components/app/ui/controls";
import { LivePill, OfflinePill } from "@/components/app/ui/feedback";
import { Sheet } from "@/components/app/ui/sheet";
import { MenuTile } from "./menu-tile";
import { ModifierSheet } from "./modifier-sheet";
import { CartPanel } from "./cart-panel";
import { CheckoutSheet } from "./checkout-sheet";

export function CashierScreen() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [orderType, setOrderType] = useState<OrderType>("dine-in");
  const [discount, setDiscount] = useState<DiscountKind>("none");
  const [checkout, setCheckout] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderSeq, setOrderSeq] = useState(142);
  const [offline, setOffline] = useState(false);
  const orderNo = `#0${orderSeq}`;

  const items = useMemo(
    () =>
      MENU.filter((m) => (cat === "All" || m.category === cat) && m.name.toLowerCase().includes(q.trim().toLowerCase())),
    [cat, q],
  );
  const countFor = (id: string) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const total = computeTotals(lines, discount).total;

  const add = useCallback((item: MenuItem, choices: OptionChoice[], qty: number) => {
    const key = `${item.id}:${choices.map((c) => c.id).sort().join(",")}`;
    setLines((ls) => {
      const found = ls.find((l) => l.key === key);
      if (found) return ls.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
      return [...ls, { key, item, qty, choices }];
    });
    setPicking(null);
  }, []);

  function select(item: MenuItem) {
    if (item.optionGroups?.length) setPicking(item);
    else add(item, [], 1);
  }

  function setQty(key: string, qty: number) {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty } : l))));
  }

  function reset() {
    setLines([]);
    setDiscount("none");
    setCheckout(false);
    setCartOpen(false);
    setOrderSeq((n) => n + 1);
  }

  const cart = (
    <CartPanel
      lines={lines}
      orderNo={orderNo}
      orderType={orderType}
      onOrderType={setOrderType}
      discount={discount}
      onDiscount={setDiscount}
      table="4"
      onQty={setQty}
      onClear={() => setLines([])}
      onCharge={() => setCheckout(true)}
    />
  );

  return (
    <AppShell
      title="Register"
      actions={
        <button type="button" onClick={() => setOffline((o) => !o)} className="min-h-11 rounded-full px-1" title="Demo: toggle offline">
          {offline ? <OfflinePill queued={3} /> : <LivePill label="Online · synced" />}
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:h-[calc(100dvh-64px)] lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
        {/* Menu */}
        <section aria-label="Menu" className="flex min-h-0 min-w-0 flex-col">
          <div className="space-y-3 border-b border-line bg-paper px-4 py-3 sm:px-6">
            <label className="relative block">
              <span className="sr-only">Search menu</span>
              <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-subtle" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search item…"
                className="h-12 w-full rounded-full border border-line bg-mist pl-12 pr-4 text-[16px] placeholder:text-subtle focus:border-pandan-600 focus:bg-paper focus:outline-none focus:ring-4 focus:ring-pandan-50"
              />
            </label>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
              {CATEGORIES.map((c) => (
                <Chip
                  key={c}
                  active={cat === c}
                  onClick={() => setCat(c)}
                  count={c === "All" ? MENU.length : MENU.filter((m) => m.category === c).length}
                >
                  {c}
                </Chip>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {items.map((m) => (
                <MenuTile key={m.id} item={m} inCart={countFor(m.id)} onSelect={select} />
              ))}
            </div>
            {items.length === 0 && <p className="py-16 text-center text-[15px] text-muted">Walang item na &ldquo;{q}&rdquo;.</p>}
          </div>
        </section>

        {/* Cart: side panel on lg, sheet below */}
        <aside aria-label="Current order" className="hidden min-h-0 border-l border-line bg-paper lg:block">
          {cart}
        </aside>
      </div>

      {/* Mobile/tablet portrait: sticky order bar */}
      <div className="fixed inset-x-0 bottom-[64px] z-30 px-4 pb-3 lg:hidden">
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="flex h-16 w-full items-center justify-between rounded-full bg-ink px-6 text-on-ink shadow-[0_20px_40px_-16px_rgba(14,17,22,0.6)]"
        >
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            <ShoppingBag className="size-5" /> {count ? `View order · ${count}` : "No items yet"}
          </span>
          <span className="tnum text-[17px] font-semibold">{peso(total)}</span>
        </button>
      </div>
      <Sheet open={cartOpen && !checkout} onClose={() => setCartOpen(false)} title="Current order">
        <div className="-mx-5 -my-5 h-[70dvh] sm:-mx-6">{cart}</div>
      </Sheet>

      <ModifierSheet item={picking} onClose={() => setPicking(null)} onAdd={add} />
      <CheckoutSheet
        open={checkout}
        onClose={() => setCheckout(false)}
        onComplete={reset}
        lines={lines}
        discount={discount}
        orderNo={orderNo}
      />
    </AppShell>
  );
}
