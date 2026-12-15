import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { db, oid, type VoucherDoc } from "@/server/models";
import { VoucherManager, type VoucherRow } from "@/components/app/stock/voucher-manager";
import { Banner } from "@/components/app/ui/feedback";

export const metadata = { title: "Vouchers" };
export const dynamic = "force-dynamic";

export default async function VouchersPage() {
  const u = await requireUser();
  if (!limitsFor(u.business.plan).inventory) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Vouchers</h1>
        <Banner status="info" title="Vouchers are on the Growth plan">Make promo codes your cashiers can apply at the register. Message Sinop to upgrade.</Banner>
      </div>
    );
  }
  const { Voucher } = await db();
  const rows = await Voucher.find({ businessId: oid(u.businessId) }).sort({ createdAt: -1 }).limit(200).lean<VoucherDoc[]>();
  const now = Date.now();
  const list: VoucherRow[] = rows.map((v) => ({
    id: String(v._id), code: v.code, kind: v.kind, value: v.value, minSpend: v.minSpend, maxUses: v.maxUses, uses: v.uses, active: v.active,
    expiresAt: v.expiresAt ? v.expiresAt.toISOString() : null, expired: !!v.expiresAt && v.expiresAt.getTime() < now,
  }));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Vouchers</h1>
        <p className="mt-1 text-[15px] text-muted">Promo codes for the register. A cashier types the code; Sinop checks it and takes it off the bill.</p>
      </div>
      <VoucherManager rows={list} canEdit={u.business.status === "active"} />
    </div>
  );
}
