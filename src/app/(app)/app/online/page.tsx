import { onlineSettings } from "@/server/online-rules";
import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { db, oid, type OnlineOrderDoc, type ShiftDoc } from "@/server/models";
import { headers } from "next/headers";
import { DesignForm } from "@/components/app/online/design-form";
import { OnlineSettingsForm, OrderInbox, type InboxOrder } from "@/components/app/online/online-parts";
import { LockedFeature } from "@/components/app/ui/locked-feature";
import { Globe } from "lucide-react";

export const metadata = { title: "Online orders" };
export const dynamic = "force-dynamic";

export default async function OnlinePage() {
  const u = await requireUser();
  const can = limitsFor(u.business.plan).onlineOrdering;
  const { Business, OnlineOrder } = await db();
  const b = await Business.findOne({ _id: oid(u.businessId) }).lean();
  const bid = oid(u.businessId);
  const [open, recent] = can
    ? await Promise.all([
        OnlineOrder.find({ businessId: bid, status: { $in: ["new", "accepted", "ready", "out_for_delivery"] } }).sort({ createdAt: 1 }).limit(100).lean<OnlineOrderDoc[]>(),
        OnlineOrder.find({ businessId: bid, status: { $in: ["completed", "cancelled"] } }).sort({ updatedAt: -1 }).limit(15).lean<OnlineOrderDoc[]>(),
      ])
    : [[], []];
  // With more than one drawer open, whoever records an online payment says which one took the money.
  const { Shift, Register } = await db();
  const [shifts, registers] = can
    ? await Promise.all([
        Shift.find({ businessId: bid, status: "open" }).lean<ShiftDoc[]>(),
        Register.find({ businessId: bid }).select("name").lean<{ _id: unknown; name: string }[]>(),
      ])
    : [[], []];
  const drawers = shifts.map((x) => ({ value: String(x._id), label: `${registers.find((r) => String(r._id) === String(x.registerId))?.name ?? "Register"} · ${x.openedBy.name}` }));
  const view = (o: OnlineOrderDoc): InboxOrder => ({
    id: String(o._id), number: o.number, status: o.status, fulfilment: o.fulfilment, name: o.customer.name, phone: o.customer.phone,
    address: o.customer.address, landmark: o.customer.landmark, note: o.customer.note, payMethod: o.payMethod, total: o.total, fee: o.fee,
    placedAt: o.createdAt.toISOString(), cancelReason: o.cancelReason,
    lines: o.lines.map((l) => ({ qty: l.qty, name: l.name, choices: l.choices.map((c) => c.label), total: l.total })),
  });
  const s = onlineSettings(b?.online);
  // The address people are really using, not a domain that may not point here yet.
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Online orders</h1>
        <p className="mt-1 text-[15px] text-muted">Your public menu page, and orders from customers.</p>
      </div>
      <OnlineSettingsForm
        slug={u.business.slug}
        origin={origin}
        canOrder={can}
        canEdit={u.business.status === "active"}
        s={{ enabled: !!s?.enabled, accepting: s?.accepting !== false, pickup: s?.pickup !== false, delivery: !!s?.delivery, deliveryFee: s?.deliveryFee ?? 0, minOrder: s?.minOrder ?? 0, note: s?.note ?? "" }}
      />
      <DesignForm logoUrl={b?.logoUrl ?? ""} coverUrl={b?.coverUrl ?? ""} color={b?.themeColor ?? "#0f7a65"} tagline={b?.tagline ?? ""} canEdit={u.business.status === "active"} />
      {can ? (
        <OrderInbox drawers={drawers} open={open.map(view)} recent={recent.map(view)} canEdit={u.business.status === "active"} />
      ) : (
        <LockedFeature
          compact
          title="Taking orders online"
          intro="Customers can already see your menu on Starter. Orders with tracking, pickup and delivery come with Growth."
          Icon={Globe}
          points={["Orders land on your phone with a sound, ready to accept.", "Customers follow their order on a tracking page.", "Set your own delivery fee and minimum order."]}
        />
      )}
    </div>
  );
}
