import { requireUser } from "@/server/guards";
import { db, oid, type AuditDoc } from "@/server/models";
import { EmptyState } from "@/components/app/ui/feedback";
import { Panel } from "@/components/app/ui/form";

export const metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

// Plain-language names for what gets recorded. Unknown actions fall back to the raw code.
const LABEL: Record<string, string> = {
  "order.discount": "Gave a discount",
  "shift.open": "Opened a shift",
  "shift.close": "Closed a shift",
  "online.settings": "Changed online ordering settings",
  "online.accepted": "Accepted an online order",
  "online.ready": "Marked an online order ready",
  "online.out_for_delivery": "Sent an online order out",
  "online.completed": "Finished an online order",
  "online.cancelled": "Cancelled an online order",
  "stock.add": "Added a stock item",
  "stock.restock": "Restocked",
  "stock.waste": "Recorded waste",
  "stock.count": "Counted stock",
  "stock.remove": "Removed a stock item",
  "recipe.save": "Changed a recipe",
  "voucher.create": "Created a voucher",
  "voucher.on": "Turned a voucher on",
  "voucher.off": "Turned a voucher off",
  "voucher.delete": "Deleted a voucher",
};
const label = (a: string) => LABEL[a] ?? a.replace(/[._]/g, " ");
const when = (d: Date) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);

function detail(a: AuditDoc): string {
  const m = (a.meta ?? {}) as Record<string, unknown>;
  const bits: string[] = [];
  if (a.target) bits.push(a.target);
  if (typeof m.amount === "number") bits.push(`₱${(m.amount / 100).toFixed(2)}`);
  if (typeof m.total === "number") bits.push(`₱${(m.total / 100).toFixed(2)}`);
  if (typeof m.delta === "number") bits.push(`${m.delta > 0 ? "+" : ""}${Math.round(m.delta * 100) / 100}`);
  if (typeof m.kind === "string") bits.push(m.kind);
  return bits.join(" · ");
}

export default async function ActivityPage() {
  const u = await requireUser();
  const { AuditLog } = await db();
  const rows = await AuditLog.find({ businessId: oid(u.businessId) }).sort({ createdAt: -1 }).limit(150).lean<AuditDoc[]>();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Activity</h1>
        <p className="mt-1 text-[15px] text-muted">The latest 150 things your team did. This list can&apos;t be edited.</p>
      </div>
      <Panel>
        {rows.length === 0 ? <EmptyState title="Nothing yet" body="Discounts, shifts, stock changes and online orders show up here." /> : (
          <ul className="divide-y divide-line">
            {rows.map((a) => (
              <li key={String(a._id)} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-3">
                <span className="min-w-0 flex-1 text-[15px]"><span className="font-medium">{a.actor.name || a.actor.kind}</span> <span className="text-muted">{label(a.action).toLowerCase()}</span></span>
                <span className="text-[13px] text-muted">{when(a.createdAt)}</span>
                {detail(a) && <span className="w-full break-words text-[13px] text-subtle">{detail(a)}</span>}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
