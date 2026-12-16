"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BarChart3, Boxes, LayoutGrid, Plus, Smartphone } from "lucide-react";
import { HOURLY, MENU, PAYMENT_MIX, TOP_ITEMS } from "@/lib/demo-data";
import { Button } from "@/components/app/ui/button";
import { ChoicePill, Chip, QtyStepper, Segmented } from "@/components/app/ui/controls";
import { Banner, EmptyState, LivePill, OfflinePill, StatusBadge } from "@/components/app/ui/feedback";
import { NumPad } from "@/components/app/ui/numpad";
import { StatCard } from "@/components/app/ui/stat-card";
import { AreaChart, BarList, StackedBar } from "@/components/app/charts";
import { MenuTile } from "@/components/app/pos/menu-tile";
import { peso } from "@/lib/money";

const SCREENS = [
  { href: "/demo/cashier", title: "Cashier register", body: "Menu grid, modifiers, cart, SC/PWD discount, cash/GCash/Maya checkout, receipt.", Icon: LayoutGrid },
  { href: "/demo/inventory", title: "Inventory", body: "Stock levels vs reorder point, status, usage today. Table on desktop, cards on phone.", Icon: Boxes },
  { href: "/demo/reports", title: "Reports", body: "KPIs, sales by hour, top items, payment mix, shift close (X-reading).", Icon: BarChart3 },
  { href: "/demo/owner", title: "Owner mobile", body: "Dark PWA for the owner's phone: live sales, alerts, cash in drawer.", Icon: Smartphone },
];

const COLORS = [
  ["Ink", "#0E1116", "text, primary dark"],
  ["Pandan 600", "#0F7A65", "primary action"],
  ["Pandan 50", "#E8F7F2", "selected / tint"],
  ["Mint", "#5EE6C3", "live, dark accent"],
  ["Calamansi", "#D8F36A", "highlight, 1/screen"],
  ["Mist", "#F5F7F6", "app background"],
  ["Line", "#E4E8E6", "borders"],
  ["Muted", "#5B6470", "secondary text"],
  ["Warning", "#E8A13A", "low stock"],
  ["Danger", "#E5484D", "void, error"],
  ["Night", "#0A0E13", "owner app base"],
  ["Night 2", "#11161D", "owner cards"],
];

function Section({ id, label, title, children }: { id: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="border-t border-line py-14">
      <p className="label">[ {label} ]</p>
      <h2 className="mt-3 font-display text-[30px] font-semibold tracking-[-0.03em]">{title}</h2>
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Spec({ name, children, note }: { name: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-paper p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <p className="font-mono text-[12px] font-medium text-ink-2">{name}</p>
        {note && <p className="text-right text-[12px] text-subtle">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function DesignSystem() {
  const [seg, setSeg] = useState<"dine-in" | "takeout" | "delivery">("dine-in");
  const [chip, setChip] = useState("All");
  const [qty, setQty] = useState(2);
  const [pill, setPill] = useState("lg");
  const [cash, setCash] = useState(50000);

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 md:px-10">
          <Link href="/" className="flex min-h-11 items-center gap-3">
            <Image src="/brand/wordmark-light.svg" alt="Sinop" width={72} height={34} className="h-7 w-auto" />
            <span className="label hidden sm:inline">[ Design system v1 ]</span>
          </Link>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto text-[13px] font-semibold">
            {[
              ["#screens", "Screens"],
              ["#tokens", "Tokens"],
              ["#components", "Components"],
              ["#data", "Data viz"],
            ].map(([h, l]) => (
              <a key={h} href={h} className="flex min-h-11 shrink-0 items-center rounded-full px-3 text-muted hover:bg-mist hover:text-ink">
                {l}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 pb-24 md:px-10">
        <div className="py-14 md:py-20">
          <p className="label">[ Sinop app · UI kit ]</p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(2.4rem,4vw+1rem,4.25rem)] font-semibold leading-[1] tracking-[-0.04em]">
            Calm on a busy counter. <em className="font-serif font-normal italic">Clear at closing time.</em>
          </h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
            Tokens and components for the register, back office and owner app. Big touch targets, tabular pesos, status always
            with icon + words, and color used only where it means something.
          </p>
        </div>

        <Section id="screens" label="01 · Screens" title="Live demos">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {SCREENS.map(({ href, title, body, Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-start gap-4 rounded-2xl border border-line bg-paper p-5 transition hover:border-ink/15 hover:shadow-[0_24px_60px_-30px_rgba(14,17,22,0.25)]"
              >
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-mist group-hover:bg-pandan-50 group-hover:text-pandan-600">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-display text-[19px] font-semibold tracking-[-0.02em]">
                    {title} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1 block text-[14px] text-muted">{body}</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>

        <Section id="tokens" label="02 · Tokens" title="Color, type, size">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {COLORS.map(([n, hex, use]) => (
              <div key={n} className="overflow-hidden rounded-2xl border border-line bg-paper">
                <div className="h-16" style={{ background: hex }} />
                <div className="p-3">
                  <p className="text-[13px] font-semibold">{n}</p>
                  <p className="font-mono text-[11px] text-muted">{hex}</p>
                  <p className="text-[11px] text-subtle">{use}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Spec name="Type scale" note="Instrument Sans / Inter">
              <div className="space-y-2">
                <p className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">₱17,420</p>
                <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">Screen title 22</p>
                <p className="text-[16px]">Body 16 · inputs never below 16 (no iOS zoom)</p>
                <p className="text-[14px] text-muted">Secondary 14</p>
                <p className="label">[ Label 11 mono ]</p>
              </div>
            </Spec>
            <Spec name="Touch targets" note="tablet-first">
              <div className="space-y-3">
                {[
                  ["44", "minimum anything", "h-11"],
                  ["56", "primary POS actions", "h-14"],
                  ["64", "Charge / Confirm", "h-16"],
                  ["72", "keypad keys", "h-[72px]"],
                ].map(([px, use, h]) => (
                  <div key={px} className="flex items-center gap-3">
                    <div className={`${h} w-14 shrink-0 rounded-xl bg-pandan-50 ring-1 ring-pandan-600/20`} />
                    <p className="text-[13px]">
                      <b className="tnum">{px}px</b> <span className="text-muted">{use}</span>
                    </p>
                  </div>
                ))}
              </div>
            </Spec>
            <Spec name="Radius & elevation">
              <div className="grid grid-cols-3 gap-3">
                {[
                  ["10", "rounded-[10px]"],
                  ["16", "rounded-2xl"],
                  ["28", "rounded-[28px]"],
                ].map(([r, c]) => (
                  <div key={r} className={`flex aspect-square items-end ${c} border border-line bg-mist p-2 text-[11px] text-muted`}>
                    {r}
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[13px] text-muted">
                Cards: 1px line border, no shadow at rest. Shadow only on hover (desktop) and on sheets.
              </p>
            </Spec>
          </div>
        </Section>

        <Section id="components" label="03 · Components" title="Building blocks">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Spec name="<Button />" note="primary · ink · ghost · soft · danger">
              <div className="flex flex-wrap gap-2">
                <Button>Save</Button>
                <Button variant="ink">Book visit</Button>
                <Button variant="ghost">Cancel</Button>
                <Button variant="soft">Hold order</Button>
                <Button variant="danger">Void</Button>
                <Button disabled>Disabled</Button>
              </div>
              <Button size="xl" className="mt-3 w-full">
                Charge <span className="tnum">{peso(44000)}</span>
              </Button>
            </Spec>

            <Spec name="<Chip /> · <Segmented />" note="chip rows use .no-scrollbar">
              <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
                {["All", "Coffee", "Non-coffee", "Bakery", "Meals"].map((c) => (
                  <Chip key={c} active={chip === c} onClick={() => setChip(c)}>
                    {c}
                  </Chip>
                ))}
              </div>
              <div className="mt-4">
                <Segmented
                  label="Order type"
                  value={seg}
                  onChange={setSeg}
                  options={[
                    { value: "dine-in", label: "Dine-in" },
                    { value: "takeout", label: "Takeout" },
                    { value: "delivery", label: "Delivery" },
                  ]}
                />
              </div>
            </Spec>

            <Spec name="<ChoicePill /> · <QtyStepper />" note="modifier sheet">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Size">
                <ChoicePill selected={pill === "reg"} label="Regular 12oz" onClick={() => setPill("reg")} />
                <ChoicePill selected={pill === "lg"} label="Large 16oz" price="+₱20" onClick={() => setPill("lg")} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[14px] text-muted">Quantity</span>
                <QtyStepper value={qty} onChange={setQty} label="Spanish Latte" min={1} />
              </div>
            </Spec>

            <Spec name="<StatusBadge /> · <Banner />" note="icon + words, never color alone">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status="success">OK</StatusBadge>
                <StatusBadge status="warning">Reorder</StatusBadge>
                <StatusBadge status="danger">Critical</StatusBadge>
                <StatusBadge status="info">Synced</StatusBadge>
                <StatusBadge status="neutral">Draft</StatusBadge>
              </div>
              <div className="mt-4 space-y-2">
                <Banner status="warning" title="Oat milk is low">900 ml left. Usually lasts until 3 PM.</Banner>
                <div className="flex flex-wrap items-center gap-3">
                  <OfflinePill queued={3} />
                  <LivePill label="Online · synced" />
                </div>
              </div>
            </Spec>

            <Spec name="<MenuTile />" note="default · in order · low · sold out">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <MenuTile item={MENU[1]} onSelect={() => {}} />
                <MenuTile item={MENU[0]} inCart={2} onSelect={() => {}} />
                <MenuTile item={MENU[12]} onSelect={() => {}} />
                <MenuTile item={MENU[9]} onSelect={() => {}} />
              </div>
            </Spec>

            <Spec name="<NumPad />" note="cash tender, whole pesos">
              <p className="tnum mb-3 font-display text-[32px] font-semibold tracking-[-0.03em]">{peso(cash)}</p>
              <NumPad value={cash} onChange={setCash} />
            </Spec>

            <Spec name="<StatCard />" note="light + dark">
              <div className="grid grid-cols-2 gap-3">
                <StatCard label="Net sales" value="₱17,420" delta={0.125} compareLabel="vs last Mon" />
                <StatCard dark label="Orders" value="124" delta={0.051} compareLabel="vs last Mon" />
              </div>
            </Spec>

            <Spec name="<EmptyState />" note="voice: warm, short">
              <EmptyState icon={<Plus className="size-6" />} title="No order yet." body="Tap an item to start. Let's make the first sale!" />
            </Spec>
          </div>
        </Section>

        <Section id="data" label="04 · Data viz" title="Charts">
          <p className="-mt-4 mb-6 max-w-2xl text-[14px] text-muted">
            Series order is fixed: <b className="text-ink">1 Cash</b> <span className="inline-block size-2.5 rounded-full bg-series-1 align-middle" />,{" "}
            <b className="text-ink">2 GCash</b> <span className="inline-block size-2.5 rounded-full bg-series-2 align-middle" />,{" "}
            <b className="text-ink">3 Maya</b> <span className="inline-block size-2.5 rounded-full bg-series-3 align-middle" />. Validated for
            color-blind separation on white and on Night 2. Every chart has a hover tooltip; single-series charts have no legend.
          </p>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Spec name="<AreaChart />" note="one series over time">
              <AreaChart data={HOURLY} label="Net sales by hour" />
            </Spec>
            <Spec name="<BarList />" note="ranking, single series">
              <BarList label="Top items" rows={TOP_ITEMS.map((t) => ({ name: t.name, value: t.sales, sub: `${t.qty} sold` }))} />
            </Spec>
            <Spec name="<StackedBar />" note="part-to-whole, ≤3 parts + legend">
              <StackedBar label="Payment mix" parts={PAYMENT_MIX} />
            </Spec>
            <div className="bg-gabi min-w-0 rounded-2xl p-5">
              <p className="mb-4 font-mono text-[12px] text-white/60">{"<AreaChart theme=\"dark\" />"}</p>
              <AreaChart data={HOURLY} theme="dark" height={150} label="Net sales by hour, dark" />
            </div>
          </div>
        </Section>
      </main>
    </div>
  );
}
