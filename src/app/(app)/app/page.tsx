import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { requireUser } from "@/server/guards";
import { db, oid } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { countActiveItems } from "@/server/menu";
import { getReport } from "@/server/reports";
import { resolveRange } from "@/lib/report-range";
import { peso } from "@/lib/money";
import { Panel } from "@/components/app/ui/form";
import { buttonClass } from "@/components/app/ui/button";
import { getT } from "@/server/lang";

export const metadata = { title: "Home" };

function Usage({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Number.isFinite(max) ? Math.min(100, Math.round((used / max) * 100)) : 8;
  const full = Number.isFinite(max) && used >= max;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[14px]">
        <span className="font-medium">{label}</span>
        <span className="tnum text-muted">
          {used} / {fmtLimit(max)}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemax={Number.isFinite(max) ? max : undefined}>
        <div className={`h-full rounded-full ${full ? "bg-warning" : "bg-pandan-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function OfficeHome({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const u = await requireUser();
  const t = await getT();
  const { welcome } = await searchParams;
  const { Staff, Register, Business } = await db();
  const bid = oid(u.businessId);
  const [staff, registers, paired, biz, items] = await Promise.all([
    Staff.countDocuments({ businessId: bid, active: true }),
    Register.countDocuments({ businessId: bid }),
    Register.countDocuments({ businessId: bid, pairedAt: { $ne: null } }),
    Business.findById(bid).lean(),
    countActiveItems(u.businessId),
  ]);
  const limits = limitsFor(u.business.plan);
  const { OnlineOrder, StockItem } = await db();
  const today = await getReport(u.businessId, resolveRange("today", undefined, undefined, limits.reportDays, new Date()));
  const [pendingOnline, lowStock] = await Promise.all([
    limits.onlineOrdering ? OnlineOrder.countDocuments({ businessId: bid, status: { $in: ["new", "accepted", "ready", "out_for_delivery"] } }) : 0,
    limits.inventory ? StockItem.countDocuments({ businessId: bid, active: true, lowAt: { $gt: 0 }, $expr: { $lte: ["$qty", "$lowAt"] } }) : 0,
  ]);

  const steps = [
    { done: !!biz?.profile?.address, label: "Add your business details (for receipts)", href: "/app/settings/profile" },
    { done: staff > 0, label: "Add your cashiers and their PINs", href: "/app/staff" },
    { done: paired > 0, label: "Turn your tablet into a register", href: "/app/registers" },
    { done: items > 0, label: "Add your menu or products", href: "/app/menu" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[clamp(1.6rem,2vw+1rem,2.2rem)] font-semibold tracking-[-0.03em]">
          {welcome ? t("home.welcome", { name: u.name.split(" ")[0] }) : t("home.greeting", { name: u.name.split(" ")[0] })}
        </h1>
        <p className="mt-1 text-[15px] text-muted">Here&apos;s what&apos;s left to get {u.business.name} selling.</p>
      </div>

      <section aria-label="Today" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Sales today", value: peso(today.totals.sales), href: "/app/reports?range=today" },
          { label: "Orders today", value: String(today.totals.orders), href: "/app/reports?range=today" },
          ...(limits.onlineOrdering ? [{ label: "Online orders open", value: String(pendingOnline), href: "/app/online", alert: pendingOnline > 0 }] : []),
          ...(limits.inventory ? [{ label: "Low on stock", value: String(lowStock), href: "/app/stock", alert: lowStock > 0 }] : []),
        ].map((k) => (
          <Link key={k.label} href={k.href} className={`rounded-2xl border bg-paper p-4 transition active:scale-[0.99] ${"alert" in k && k.alert ? "border-warning" : "border-line"}`}>
            <p className="text-[13px] text-muted">{k.label}</p>
            <p className="tnum mt-1 font-display text-[26px] font-semibold tracking-[-0.03em]">{k.value}</p>
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Get set up">
          <ol className="divide-y divide-line">
            {steps.map((s) => (
              <li key={s.label} className="flex min-h-14 items-center gap-3 py-2">
                {s.done ? (
                  <CheckCircle2 className="size-5 shrink-0 text-pandan-600" aria-label="Done" />
                ) : (
                  <Circle className="size-5 shrink-0 text-subtle" aria-label="Not done" />
                )}
                <span className={`flex-1 text-[15px] ${s.done ? "text-muted line-through" : ""}`}>{s.label}</span>
                {s.href && !s.done && (
                  <Link href={s.href} className={buttonClass("ghost", "md")} aria-label={s.label}>
                    <ArrowRight className="size-4" />
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title={`${limits.label} plan`} intro={u.business.source === "trial" ? `Free trial, ${u.business.daysLeft} ${u.business.daysLeft === 1 ? "day" : "days"} left.` : u.business.plan === "starter" ? "Free forever." : `Billed ${u.business.billingPeriod}.`}>
          <div className="space-y-5">
            <Usage label="Registers" used={registers} max={limits.registers} />
            <Usage label="Staff" used={staff} max={limits.staff} />
            <Usage label="Items" used={items} max={limits.items} />
          </div>
          {u.business.source !== "paid" && (
            <Link href="/app/billing" className={buttonClass("primary", "lg", "mt-6 w-full")}>
              {u.business.source === "trial" ? "Keep Growth" : "Upgrade"}
            </Link>
          )}
        </Panel>
      </div>
    </div>
  );
}
