import { requireUser } from "@/server/guards";
import { db, oid, type AuditDoc } from "@/server/models";
import { EmptyState } from "@/components/app/ui/feedback";
import { ActivityFeed, type FeedRow, type Kind } from "@/components/app/office/activity-feed";

export const metadata = { title: "Activity" };
export const dynamic = "force-dynamic";

// Plain sentences for what gets recorded: [title, group, icon].
const KNOWN: Record<string, [string, Kind, string]> = {
  "order.discount": ["Gave a discount", "sales", "cash"],
  "order.void": ["Voided a sale", "sales", "receipt"],
  "shift.open": ["Opened a shift", "shifts", "shift"],
  "shift.opened": ["Opened a shift", "shifts", "shift"],
  "shift.close": ["Closed a shift", "shifts", "shift"],
  "shift.closed": ["Closed a shift", "shifts", "shift"],
  "register.unlocked": ["Signed in on the register", "shifts", "register"],
  "register.paired": ["Paired a register", "account", "register"],
  "item.sold_out": ["Marked sold out", "menu", "menu"],
  "item.back_in_stock": ["Back on sale", "menu", "menu"],
  "online.settings": ["Changed online ordering", "online", "online"],
  "online.accepted": ["Accepted an online order", "online", "online"],
  "online.ready": ["Online order is ready", "online", "online"],
  "online.out_for_delivery": ["Sent an online order out", "online", "online"],
  "online.completed": ["Finished an online order", "online", "online"],
  "online.cancelled": ["Cancelled an online order", "online", "online"],
  "stock.add": ["Added a stock item", "menu", "stock"],
  "stock.restock": ["Restocked", "menu", "stock"],
  "stock.waste": ["Recorded waste", "menu", "stock"],
  "stock.count": ["Counted stock", "menu", "stock"],
  "stock.remove": ["Removed a stock item", "menu", "stock"],
  "recipe.save": ["Changed a recipe", "menu", "menu"],
  "voucher.create": ["Created a voucher", "sales", "voucher"],
  "voucher.on": ["Turned a voucher on", "sales", "voucher"],
  "voucher.off": ["Turned a voucher off", "sales", "voucher"],
  "voucher.delete": ["Deleted a voucher", "sales", "voucher"],
  "billing.trial_started": ["Started the free trial", "account", "account"],
  "billing.upgrade_requested": ["Asked to upgrade", "account", "account"],
  "business.created": ["Created the business", "account", "account"],
  "business.profile_updated": ["Updated business details", "account", "account"],
  "staff.updated": ["Edited a team member", "team", "team"],
  "online.design": ["Changed the menu page design", "online", "online"],
  "demo.added": ["Added demo data", "account", "account"],
  "demo.removed": ["Removed demo data", "account", "account"],
  "hq.payment_confirmed": ["Payment confirmed by Sinop", "account", "account"],
  "hq.plan_changed": ["Plan changed by Sinop", "account", "account"],
  "user.name_changed": ["Changed their name", "team", "team"],
};
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function describe(action: string): [string, Kind, string] {
  if (KNOWN[action]) return KNOWN[action];
  const title = sentence(action.replace(/[._]/g, " "));
  if (action.startsWith("staff")) return [title, "team", "team"];
  if (/^(item|category|addon|option)/.test(action)) return [title, "menu", "menu"];
  return [title, "account", "account"];
}

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", ...o }).format(d);
const dayKey = (d: Date) => fmt(d, { weekday: "long", month: "long", day: "numeric" });
const RAW_ID = /^[a-f0-9]{24}$/i;

export default async function ActivityPage() {
  const u = await requireUser();
  const { AuditLog, Register, Staff } = await db();
  const bid = oid(u.businessId);
  const [logs, registers, staff] = await Promise.all([
    AuditLog.find({ businessId: bid }).sort({ createdAt: -1 }).limit(150).lean<AuditDoc[]>(),
    Register.find({ businessId: bid }).lean<{ _id: unknown; name: string }[]>(),
    Staff.find({ businessId: bid }).lean<{ _id: unknown; name: string }[]>(),
  ]);
  // The log stores ids for some things; show the name instead, never the id.
  const names = new Map([...registers, ...staff].map((r) => [String(r._id), r.name]));
  const today = dayKey(new Date());
  const yesterday = dayKey(new Date(Date.now() - 86_400_000));

  const rows: FeedRow[] = logs.map((a) => {
    const [title, kind, icon] = describe(a.action);
    const m = (a.meta ?? {}) as Record<string, unknown>;
    const money = typeof m.total === "number" ? m.total : typeof m.amount === "number" ? m.amount : null;
    const target = a.target ? (names.get(a.target) ?? (RAW_ID.test(a.target) ? "" : a.target)) : "";
    const delta = typeof m.delta === "number" ? `${m.delta > 0 ? "+" : ""}${Math.round(m.delta * 100) / 100}` : "";
    const day = dayKey(a.createdAt);
    return {
      id: String(a._id),
      kind,
      icon,
      title,
      who: a.actor.name || sentence(a.actor.kind),
      detail: [target, delta].filter(Boolean).join(" "),
      amount: money === null ? "" : `₱${(money / 100).toFixed(2)}`,
      time: fmt(a.createdAt, { hour: "numeric", minute: "2-digit" }),
      day: day === today ? "Today" : day === yesterday ? "Yesterday" : day,
    };
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Activity</h1>
        <p className="mt-1 text-[15px] text-muted">What your team did, newest first. Nobody can edit this.</p>
      </div>
      {rows.length === 0 ? <EmptyState title="Nothing yet" body="Discounts, shifts, stock changes and online orders show up here." /> : <ActivityFeed rows={rows} />}
    </div>
  );
}
