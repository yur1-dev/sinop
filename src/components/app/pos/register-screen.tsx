"use client";

import { useT } from "@/components/app/lang-provider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag } from "lucide-react";
import type { CartLine, DiscountKind, MenuItem, OptionChoice, OptionGroup, OrderType, PlaceOrderInput, PlaceOrderResult, ReceiptData } from "@/types/pos";
import type { MenuData } from "@/server/menu";
import { placeOrder } from "@/server/actions/register";
import { priceOrder, receiptNo as fmtReceiptNo } from "@/server/pricing";
import { UserError } from "@/server/validate";
import { nextLocalNo, putQueued } from "@/lib/offline-queue";
import { computeTotals, peso, type VoucherDef } from "@/lib/money";
import { canBluetoothPrint, getSavedPrinter, printReceiptBluetooth } from "@/lib/native";
import { Chip } from "@/components/app/ui/controls";
import { Sheet } from "@/components/app/ui/sheet";
import { MenuTile } from "./menu-tile";
import { ModifierSheet } from "./modifier-sheet";
import { CartPanel } from "./cart-panel";
import { PaySheet, type PayInput } from "./pay-sheet";
import { KitchenTicket, OrderReceipt } from "./order-receipt";
import { SyncStatus } from "./sync-status";
import { useOfflineQueue } from "./use-offline-queue";

export type ReceiptHeader = { business: ReceiptData["business"]; branch: string; register: string; registerId: string; cashier: string };

const OTHER = "Other";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return online;
}

/** The real cashier screen: the server's menu in, a server-priced order out. */
export function RegisterScreen({ menu, nextSeq, canPromo, canVoucher, header, bar }: { menu: MenuData; nextSeq: number; canPromo: boolean; canVoucher: boolean; header: ReceiptHeader; bar: React.ReactNode }) {
  const router = useRouter();
  const t = useT();
  const online = useOnline();
  const queue = useOfflineQueue(header.registerId);

  // Offline support: a service worker keeps this screen loadable with no connection (production, or when switched on for testing).
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production" || localStorage.getItem("sinop-sw") === "1") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);

  const catName = useMemo(() => new Map(menu.categories.map((c) => [c.id, c.name])), [menu.categories]);
  const items = useMemo<MenuItem[]>(
    () =>
      menu.items.map((i) => ({
        id: i.id,
        name: i.name,
        category: (i.categoryId && catName.get(i.categoryId)) || OTHER,
        price: i.price,
        swatch: i.swatch,
        imageUrl: i.imageUrl || undefined,
        available: i.available,
        optionGroups: i.optionGroupIds,
      })),
    [menu.items, catName],
  );
  const groups = useMemo<Record<string, OptionGroup>>(
    () => Object.fromEntries(menu.groups.map((g) => [g.id, { id: g.id, name: g.name, type: g.type, required: g.required, max: g.max ?? undefined, choices: g.choices }])),
    [menu.groups],
  );
  const cats = useMemo(() => {
    const names = menu.categories.map((c) => c.name);
    if (items.some((i) => i.category === OTHER)) names.push(OTHER);
    return ["All", ...names];
  }, [menu.categories, items]);

  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<MenuItem | null>(null);
  const [orderType, setOrderType] = useState<OrderType>("dine-in");
  const [table, setTable] = useState("");
  const [discount, setDiscount] = useState<DiscountKind>("none");
  const [voucher, setVoucher] = useState<VoucherDef | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [seq, setSeq] = useState(nextSeq);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [printing, setPrinting] = useState<{ kind: "receipt" | "kitchen"; data: ReceiptData } | null>(null);
  const clientId = useRef(newId());

  // Another register may have sold meanwhile; follow the server's number.
  useEffect(() => setSeq((s) => Math.max(s, nextSeq)), [nextSeq]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((m) => (cat === "All" || m.category === cat) && m.name.toLowerCase().includes(needle));
  }, [items, cat, q]);
  const countFor = (id: string) => lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);
  // A voucher only counts while the order still meets its minimum spend (the server checks again).
  const subtotal = computeTotals(lines, "none").total;
  const effDiscount: DiscountKind = discount === "voucher" && !(voucher && subtotal >= voucher.minSpend) ? "none" : discount;
  const total = computeTotals(lines, effDiscount, voucher).total;
  const orderNo = `#${seq}`;

  const add = useCallback((item: MenuItem, choices: OptionChoice[], qty: number) => {
    const key = `${item.id}:${choices.map((c) => c.id).sort().join(",")}`;
    setLines((ls) => {
      const found = ls.find((l) => l.key === key);
      if (found) return ls.map((l) => (l.key === key ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      return [...ls, { key, item, qty, choices }];
    });
    setPicking(null);
  }, []);

  function select(item: MenuItem) {
    if (item.optionGroups?.some((id) => groups[id])) setPicking(item);
    else add(item, [], 1);
  }

  function setQty(key: string, qty: number) {
    setLines((ls) => (qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, qty: Math.min(99, qty) } : l))));
  }

  /** No connection: price the sale here with the same rules as the server, keep it on this device, print a temporary slip. */
  async function saveOffline(input: PlaceOrderInput) {
    let priced;
    try {
      priced = priceOrder(input, menu, { canPromo });
    } catch (e) {
      return { ok: false as const, error: e instanceof UserError ? e.message : "This sale couldn't be saved. Check the order and try again." };
    }
    const localNo = nextLocalNo(header.registerId);
    const slip: ReceiptData = {
      receiptNo: `OFFLINE-${localNo}`,
      provisional: true,
      when: input.soldAt ?? new Date().toISOString(),
      business: header.business,
      branch: header.branch,
      register: header.register,
      cashier: header.cashier,
      orderType: input.orderType,
      table: input.orderType === "dine-in" ? input.table : "",
      lines: priced.lines.map((l) => ({ qty: l.qty, name: l.name, choices: l.choices.map((c) => c.label), total: l.total })),
      subtotal: priced.subtotal,
      discount: priced.discount,
      total: priced.total,
      payment: priced.payment,
    };
    try {
      await putQueued({ clientId: input.clientId, registerId: header.registerId, input, soldAt: slip.when, localNo, total: priced.total, status: "pending", receipt: slip });
    } catch {
      return { ok: false as const, error: "This device couldn't save the sale. Don't close the register; try again once you're online." };
    }
    return { ok: true as const, receipt: slip };
  }

  async function submit(p: PayInput) {
    const input: PlaceOrderInput = {
      clientId: clientId.current,
      orderType,
      table,
      discount: { kind: effDiscount, idNo: effDiscount === "voucher" ? (voucher?.code ?? "") : p.idNo, holder: p.holder },
      lines: lines.map((l) => ({ itemId: l.item.id, qty: l.qty, choiceIds: l.choices.map((c) => c.id) })),
      payment: { method: p.method, tendered: p.tendered, ref: p.ref },
      soldAt: new Date().toISOString(),
    };
    let res: PlaceOrderResult;
    if (!navigator.onLine) res = await saveOffline(input);
    else {
      try {
        res = await placeOrder(input);
      } catch {
        // Connection dropped mid-sale. Safe to queue: the same clientId can never create two orders.
        res = await saveOffline(input);
      }
    }
    if (res.ok) {
      setReceipt(res.receipt);
      if (!res.receipt.provisional) setSeq(Number(res.receipt.receiptNo) + 1);
      else queue.refresh();
    }
    return res;
  }

  function newOrder() {
    setLines([]);
    setDiscount("none");
    setVoucher(null);
    setTable("");
    setReceipt(null);
    setCheckout(false);
    setCartOpen(false);
    clientId.current = newId();
    router.refresh(); // pick up price / sold-out changes made in the back office
  }

  /** Inside the Android app with a printer chosen: print over Bluetooth. Anywhere else (or if that fails): the browser print dialog. */
  async function printNow(kind: "receipt" | "kitchen", data: ReceiptData) {
    const sp = getSavedPrinter();
    if (sp && canBluetoothPrint()) {
      try {
        await printReceiptBluetooth(kind, data, sp);
        return;
      } catch {
        /* fall through to the browser dialog so the customer still gets a receipt */
      }
    }
    setPrinting({ kind, data });
  }

  // Printing: render the ticket into the print-only block, then open the browser's print dialog.
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(null);
    window.addEventListener("afterprint", done);
    const t = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  const cart = (
    <CartPanel
      lines={lines}
      orderNo={orderNo}
      orderType={orderType}
      onOrderType={setOrderType}
      discount={discount}
      onDiscount={setDiscount}
      discounts={[...(canPromo ? ["none", "sc", "pwd", "promo10"] : ["none", "sc", "pwd"]), ...(canVoucher && online ? ["voucher"] : [])] as DiscountKind[]}
      voucher={voucher}
      onVoucher={setVoucher}
      table={table}
      onTable={setTable}
      onQty={setQty}
      onClear={() => setLines([])}
      onCharge={() => setCheckout(true)}
    />
  );

  return (
    <>
      <div className="flex min-h-dvh flex-col bg-mist lg:h-dvh print:hidden">
        {bar}
        <SyncStatus online={online} q={queue} />
        <div className="grid grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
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
                {cats.map((c) => (
                  <Chip key={c} active={cat === c} onClick={() => setCat(c)} count={c === "All" ? items.length : items.filter((m) => m.category === c).length}>
                    {c}
                  </Chip>
                ))}
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-28 sm:p-6 sm:pb-28 lg:pb-6">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {visible.map((m) => (
                  <MenuTile key={m.id} item={m} inCart={countFor(m.id)} onSelect={select} />
                ))}
              </div>
              {items.length === 0 && <p className="py-16 text-center text-[15px] text-muted">{t("register.noMenu")}</p>}
              {items.length > 0 && visible.length === 0 && <p className="py-16 text-center text-[15px] text-muted">Walang item na &ldquo;{q}&rdquo;.</p>}
            </div>
          </section>

          <aside aria-label="Current order" className="hidden min-h-0 border-l border-line bg-paper lg:block">
            {cart}
          </aside>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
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

        <ModifierSheet item={picking} onClose={() => setPicking(null)} onAdd={add} groups={groups} />
        <PaySheet
          open={checkout}
          onClose={() => setCheckout(false)}
          total={total}
          discount={effDiscount}
          orderNo={orderNo}
          receipt={receipt}
          onSubmit={submit}
          onPrint={printNow}
          onNewOrder={newOrder}
        />
      </div>

      {/* Print-only: the ticket the browser prints (58mm roll). Everything above is hidden when printing. */}
      <div className="hidden print:block">
        <style>{"@page{size:58mm auto;margin:0}"}</style>
        {printing?.kind === "receipt" && <OrderReceipt data={printing.data} className="print:w-[58mm] print:px-1 print:text-[10px] print:leading-[1.4]" />}
        {printing?.kind === "kitchen" && <KitchenTicket data={printing.data} className="print:w-[58mm] print:px-1" />}
      </div>
    </>
  );
}
