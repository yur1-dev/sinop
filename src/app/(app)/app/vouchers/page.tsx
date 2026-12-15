import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { db, oid, type VoucherDoc } from "@/server/models";
import { VoucherManager, type VoucherRow } from "@/components/app/stock/voucher-manager";
import { LockedFeature } from "@/components/app/ui/locked-feature";
import { Ticket } from "lucide-react";

export const metadata = { title: "Vouchers" };
export const dynamic = "force-dynamic";

export default async function VouchersPage() {
  const u = await requireUser();
  if (!limitsFor(u.business.plan).inventory) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Vouchers</h1>
        <LockedFeature
          title="Vouchers and promo codes"
          intro="Give a code your cashier types at the register. Sinop checks it and takes it off the bill."
          Icon={Ticket}
          points={[
            "Percent or peso discounts, with a minimum spend.",
            "Limit how many times a code can be used, and when it expires.",
            "See which codes actually brought people in.",
          ]}
          sampleTitle="Vouchers"
          sample={[
            { a: "KAPE10", b: "10% off · min spend ₱200 · used 18 of 50", tag: "Active" },
            { a: "BAGONG50", b: "₱50 off · first order · used 7", tag: "Active" },
            { a: "TAGINIT", b: "15% off · expired last Friday", tag: "Expired", tone: "warn" },
          ]}
        />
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
