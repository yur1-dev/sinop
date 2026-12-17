import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { requireUser } from "@/server/guards";
import { db, oid, type StaffDoc } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { Avatar } from "@/components/app/ui/avatar";
import { Panel } from "@/components/app/ui/form";
import { AddStaffForm, EditStaffForm, ResetPinForm, ToggleStaff } from "@/components/app/office/staff-forms";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const u = await requireUser();
  const { Staff } = await db();
  const staff = await Staff.find({ businessId: oid(u.businessId) }).sort({ active: -1, name: 1 }).lean<StaffDoc[]>();
  const limits = limitsFor(u.business.plan);
  const active = staff.filter((s) => s.active).length;
  const canEdit = u.role === "owner" && u.business.status === "active";
  const pct = Number.isFinite(limits.staff) ? Math.min(100, (active / limits.staff) * 100) : 10;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Your team</h1>
        <p className="mt-1 text-[15px] text-muted">
          {active} of {fmtLimit(limits.staff)} staff on {limits.label}
        </p>
        <div className="mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-pandan-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <li>
          <Link href="/app/settings/account" prefetch className="flex h-full min-h-[88px] items-center gap-4 rounded-3xl border border-pandan-600/50 bg-paper p-4 transition">
            <Avatar name={u.name} url={u.avatarUrl} className="size-14 text-[22px]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[17px] font-semibold">{u.name} (you)</span>
              <span className="block text-[13px] text-muted">{u.title || "Owner"}. Tap to edit your profile</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-subtle" aria-hidden />
          </Link>
        </li>
        {staff.map((s) => (
          <li key={String(s._id)} className="rounded-3xl border border-line bg-paper p-4">
            <div className={`flex items-center gap-4 ${s.active ? "" : "opacity-60"}`}>
              <Avatar name={s.name} className="size-14 text-[22px]" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-semibold">{s.name}</p>
                <p className="truncate text-[13px] text-muted">
                  {s.title || (s.role === "manager" ? "Manager" : "Cashier")}
                  {s.title ? ` · ${s.role} access` : ""}
                  {s.active ? "" : ", turned off"}
                </p>
              </div>
            </div>
            {canEdit && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <EditStaffForm staffId={String(s._id)} name={s.name} title={s.title ?? ""} role={s.role} />
                {s.active && <ResetPinForm staffId={String(s._id)} name={s.name} />}
                <ToggleStaff staffId={String(s._id)} active={s.active} />
              </div>
            )}
          </li>
        ))}
      </ul>

      {canEdit && (
        <Panel title="Add someone" intro="Everyone gets their own PIN, so you know who rang up each sale.">
          <AddStaffForm />
        </Panel>
      )}
    </div>
  );
}
