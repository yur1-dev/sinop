import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, ChevronRight, Circle, Gift, LayoutGrid, PlusCircle, Users } from "lucide-react";
import { requireUser } from "@/server/guards";
import { db, oid } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { countActiveItems } from "@/server/menu";
import { getReport } from "@/server/reports";
import { resolveRange } from "@/lib/report-range";
import { peso } from "@/lib/money";
import { getT } from "@/server/lang";

export const metadata = { title: "Home" };

const ACTIONS = [
  { href: "/pos", label: "Sell", Icon: LayoutGrid, tone: "bg-pandan-600 text-white" },
  { href: "/app/menu", label: "Menu", Icon: PlusCircle, tone: "bg-sinag/15 text-sinag" },
  { href: "/app/reports", label: "Reports", Icon: BarChart3, tone: "bg-ube/15 text-ube" },
  { href: "/app/staff", label: "Team", Icon: Users, tone: "bg-warning/15 text-warning" },
];

function Usage({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Number.isFinite(max) ? Math.min(100, Math.round((used / max) * 100)) : 8;
  return (
    <div>
      <p className="text-[12px] text-muted">{label}</p>
      <p className="tnum text-[15px] font-semibold">
        {used} <span className="font-normal text-subtle">/ {fmtLimit(max)}</span>
      </p>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemax={Number.isFinite(max) ? max : undefined}>
        <div className={`h-full rounded-full ${Number.isFinite(max) && used >= max ? "bg-warning" : "bg-pandan-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function OfficeHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const u = await requireUser();
  const t = await getT();
  const { welcome } = await searchParams;
  const { Staff, Register, Business, OnlineOrder, StockItem, Item } = await db();
  const bid = oid(u.businessId);
  const limits = limitsFor(u.business.plan);
  const [staff, registers, paired, biz, items, today, week, pendingOnline, lowStock] = await Promise.all([
    Staff.countDocuments({ businessId: bid, active: true }),
    Register.countDocuments({ businessId: bid }),
    Register.countDocuments({ businessId: bid, pairedAt: { $ne: null } }),
    Business.findById(bid).lean<{ profile?: { address?: string } }>(),
    countActiveItems(u.businessId),
    getReport(u.businessId, resolveRange("today", undefined, undefined, limits.reportDays, new Date())),
    getReport(u.businessId, resolveRange("7d", undefined, undefined, limits.reportDays, new Date())),
    limits.onlineOrdering ? OnlineOrder.countDocuments({ businessId: bid, status: { $in: ["new", "accepted", "ready", "out_for_delivery"] } }) : 0,
    limits.inventory ? StockItem.countDocuments({ businessId: bid, active: true, lowAt: { $gt: 0 }, $expr: { $lte: ["$qty", "$lowAt"] } }) : 0,
  ]);

  // Pictures for this week's best sellers (receipts keep names, so match on the name).
  const top = week.top.slice(0, 6);
  const pictured = top.length
    ? await Item.find({ businessId: bid, name: { $in: top.map((i) => i.name) } }).lean<{ name: string; swatch: string; image?: { url?: string } }[]>()
    : [];
  const picture = new Map(pictured.map((i) => [i.name, i]));
  const best = Math.max(1, ...week.byDay.map((d) => d.sales));

  const steps = [
    { done: !!biz?.profile?.address, label: "Add your business details", href: "/app/settings/profile" },
    { done: staff > 0, label: "Add your cashiers and their PINs", href: "/app/staff" },
    { done: paired > 0, label: "Turn your tablet into a register", href: "/app/registers" },
    { done: items > 0, label: "Add your menu or products", href: "/app/menu" },
  ];
  const left = steps.filter((s) => !s.done).length;
  const alerts = [
    ...(pendingOnline ? [{ href: "/app/online", text: `${pendingOnline} online ${pendingOnline === 1 ? "order" : "orders"} waiting` }] : []),
    ...(lowStock ? [{ href: "/app/stock", text: `${lowStock} ${lowStock === 1 ? "item is" : "items are"} low on stock` }] : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[clamp(1.6rem,2vw+1rem,2.2rem)] font-semibold tracking-[-0.03em]">
          {welcome ? t("home.welcome", { name: u.name.split(" ")[0] }) : t("home.greeting", { name: u.name.split(" ")[0] })}
        </h1>
        <p className="text-[15px] text-muted">{u.business.name}</p>
      </div>

      <Link href="/app/reports?range=today" prefetch className="hero-card relative block overflow-hidden rounded-[28px] p-5 text-white sm:p-7">
        <p className="text-[14px] font-medium text-white/75">Sales today</p>
        <p className="tnum mt-1 font-display text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[52px]">{peso(today.totals.sales)}</p>
        <p className="mt-2 text-[14px] text-white/75">
          {today.totals.orders} {today.totals.orders === 1 ? "order" : "orders"}
          {today.totals.orders > 0 && `, ${peso(today.totals.average)} each on average`}
        </p>
        <div className="mt-5 flex h-14 items-end gap-1.5" aria-hidden>
          {week.byDay.map((d, i) => (
            <span key={d.day} className={`flex-1 rounded-md ${i === week.byDay.length - 1 ? "bg-mint" : "bg-white/25"}`} style={{ height: `${Math.max(8, (d.sales / best) * 100)}%` }} />
          ))}
        </div>
        <p className="mt-2 flex items-center justify-between text-[12px] text-white/65">
          <span>Last 7 days: {peso(week.totals.sales, { decimals: false })}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-white">
            Full report <ArrowRight className="size-3.5" aria-hidden />
          </span>
        </p>
      </Link>

      <nav aria-label="Shortcuts" className="grid grid-cols-4 gap-3">
        {ACTIONS.map(({ href, label, Icon, tone }) => (
          <Link key={href} href={href} prefetch className="flex flex-col items-center gap-2 transition">
            <span className={`inline-flex aspect-square w-full max-w-[76px] items-center justify-center rounded-3xl ${tone}`}>
              <Icon className="size-7" aria-hidden />
            </span>
            <span className="text-[13px] font-semibold">{label}</span>
          </Link>
        ))}
      </nav>

      {alerts.map((a) => (
        <Link key={a.href} href={a.href} className="flex min-h-14 items-center gap-3 rounded-3xl border border-warning bg-paper px-4 text-[15px] font-semibold">
          <span className="live-dot" aria-hidden />
          <span className="flex-1">{a.text}</span>
          <ChevronRight className="size-4 text-subtle" aria-hidden />
        </Link>
      ))}

      {u.business.source !== "paid" && (
        <Link href="/app/billing" prefetch className="promo-card flex items-center gap-4 overflow-hidden rounded-[28px] p-5 text-[#1d1403]">
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">
              {u.business.source === "trial" ? `${u.business.daysLeft} ${u.business.daysLeft === 1 ? "day" : "days"} of free Growth left` : "Unlock Growth"}
            </span>
            <span className="mt-1 block text-[13px] font-medium opacity-80">Stock, online orders and full history. ₱799 a month.</span>
            <span className="mt-3 inline-flex h-9 items-center rounded-full bg-[#1d1403] px-4 text-[13px] font-semibold text-white">{u.business.source === "trial" ? "Keep it" : "See plans"}</span>
          </span>
          <Gift className="size-16 shrink-0 rotate-6 opacity-80" strokeWidth={1.5} aria-hidden />
        </Link>
      )}

      {top.length > 0 && (
        <section aria-labelledby="best">
          <h2 id="best" className="mb-3 font-display text-[20px] font-semibold tracking-[-0.02em]">
            Best sellers this week
          </h2>
          <ul className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:mx-0 sm:scroll-px-0 sm:px-0">
            {top.map((i, n) => {
              const p = picture.get(i.name);
              return (
                <li key={i.name} className="w-40 shrink-0 snap-start">
                  <span className="relative block aspect-square overflow-hidden rounded-3xl border border-line" style={{ background: p?.swatch ?? "var(--color-mist)" }}>
                    {p?.image?.url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image.url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
                    )}
                    <span className="tnum absolute left-2 top-2 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-black/65 px-2 text-[12px] font-bold text-white">{n + 1}</span>
                  </span>
                  <p className="mt-2 truncate text-[14px] font-semibold">{i.name}</p>
                  <p className="tnum text-[13px] text-muted">
                    {i.qty} sold · {peso(i.sales, { decimals: false })}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {left > 0 && (
        <section className="rounded-[28px] border border-line bg-paper p-5">
          <h2 className="font-display text-[18px] font-semibold">
            {left} {left === 1 ? "step" : "steps"} to finish setting up
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {steps.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="flex min-h-14 items-center gap-3">
                  {s.done ? <CheckCircle2 className="size-5 shrink-0 text-pandan-600" aria-label="Done" /> : <Circle className="size-5 shrink-0 text-subtle" aria-label="Not done" />}
                  <span className={`flex-1 text-[15px] ${s.done ? "text-muted line-through" : "font-medium"}`}>{s.label}</span>
                  {!s.done && <ChevronRight className="size-4 text-subtle" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={`${limits.label} plan`} className="rounded-[28px] border border-line bg-paper p-5">
        <p className="mb-3 text-[13px] font-semibold text-muted">{limits.label} plan</p>
        <div className="grid grid-cols-3 gap-4">
          <Usage label="Registers" used={registers} max={limits.registers} />
          <Usage label="Staff" used={staff} max={limits.staff} />
          <Usage label="Items" used={items} max={limits.items} />
        </div>
      </section>
    </div>
  );
}
