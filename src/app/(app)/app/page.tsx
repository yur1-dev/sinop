import Link from "next/link";
import { ArrowRight, BarChart3, CheckCircle2, ChevronRight, Circle, Gift, LayoutGrid, Users, UtensilsCrossed } from "lucide-react";
import { requireUser } from "@/server/guards";
import { db, oid } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { countActiveItems } from "@/server/menu";
import { getReport } from "@/server/reports";
import { resolveRange } from "@/lib/report-range";
import { PlanBadge } from "@/components/app/ui/plan-badge";
import { CountUp } from "@/components/app/ui/count-up";
import { peso } from "@/lib/money";
import { getT } from "@/server/lang";

export const metadata = { title: "Home" };

const ACTIONS = [
  { href: "/pos", label: "Sell", Icon: LayoutGrid },
  { href: "/app/menu", label: "Menu", Icon: UtensilsCrossed },
  { href: "/app/reports", label: "Reports", Icon: BarChart3 },
  { href: "/app/staff", label: "Team", Icon: Users },
];

function Usage({ label, used, max }: { label: string; used: number; max: number }) {
  const limited = Number.isFinite(max);
  const full = limited && used >= max;
  return (
    <div className="rounded-2xl bg-mist p-3">
      <p className="tnum font-display text-[24px] font-semibold leading-none">{used}</p>
      <p className="mt-1 text-[13px] font-semibold">{label}</p>
      <p className="text-[12px] text-muted">{limited ? `of ${fmtLimit(max)}` : "No limit"}</p>
      {limited && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemax={max}>
          <div className={`h-full rounded-full ${full ? "bg-warning" : "bg-pandan-500"}`} style={{ width: `${Math.min(100, Math.round((used / max) * 100))}%` }} />
        </div>
      )}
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
        <p className="tnum mt-1 font-display text-[40px] font-semibold leading-none tracking-[-0.04em] sm:text-[52px]"><CountUp centavos={today.totals.sales} /></p>
        <p className="mt-2 text-[14px] text-white/75">
          {today.totals.orders} {today.totals.orders === 1 ? "order" : "orders"}
          {today.totals.orders > 0 && `, ${peso(today.totals.average)} each on average`}
        </p>
        <div className="mt-5 flex h-14 items-end gap-1.5" aria-hidden>
          {week.byDay.map((d, i) => (
            <span key={d.day} className={`grow-up flex-1 rounded-md ${i === week.byDay.length - 1 ? "bg-mint" : "bg-white/25"}`} style={{ height: `${Math.max(8, (d.sales / best) * 100)}%` }} />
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
        {ACTIONS.map(({ href, label, Icon }) => (
          <Link key={href} href={href} prefetch className="flex flex-col items-center gap-2 transition">
            <span className="gem inline-flex aspect-square w-full max-w-[76px] items-center justify-center rounded-3xl">
              <Icon className="size-7" strokeWidth={1.75} aria-hidden />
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
        <Link href="/app/billing" prefetch className="gem flex items-center gap-4 overflow-hidden rounded-[28px] p-5">
          <span className="min-w-0 flex-1">
            <span className="block font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">
              {u.business.source === "trial" ? `${u.business.daysLeft} ${u.business.daysLeft === 1 ? "day" : "days"} of free Growth left` : "Unlock Growth"}
            </span>
            <span className="mt-1 block text-[13px] font-medium text-white/70">Stock, online orders and full history. ₱799 a month.</span>
            <span className="mt-3 inline-flex h-9 items-center rounded-full bg-mint px-4 text-[13px] font-semibold text-[#04231c]">{u.business.source === "trial" ? "Keep it" : "See plans"}</span>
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
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-display text-[18px] font-semibold">
            Your plan <PlanBadge label={limits.label} />
          </span>
          <Link href="/app/billing" className="inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-pandan-500">
            Manage <ChevronRight className="size-4" aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Usage label="Registers" used={registers} max={limits.registers} />
          <Usage label="Staff" used={staff} max={limits.staff} />
          <Usage label="Items" used={items} max={limits.items} />
        </div>
      </section>
    </div>
  );
}
