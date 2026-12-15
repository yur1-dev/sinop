import { requireUser } from "@/server/guards";
import { db, oid, type StaffDoc } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { Panel } from "@/components/app/ui/form";
import { EmptyState, StatusBadge } from "@/components/app/ui/feedback";
import { AddStaffForm, ResetPinForm, ToggleStaff } from "@/components/app/office/staff-forms";

export const metadata = { title: "Staff" };

export default async function StaffPage() {
  const u = await requireUser();
  const { Staff } = await db();
  const staff = await Staff.find({ businessId: oid(u.businessId) }).sort({ active: -1, name: 1 }).lean<StaffDoc[]>();
  const limits = limitsFor(u.business.plan);
  const active = staff.filter((s) => s.active).length;
  const canEdit = u.role === "owner" && u.business.status === "active";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Staff</h1>
        <p className="mt-1 text-[15px] text-muted">
          Cashiers unlock the register with a PIN. {active} of {fmtLimit(limits.staff)} on your {limits.label} plan.
        </p>
      </div>

      {canEdit && (
        <Panel title="Add staff" intro="Give each person their own PIN so you know who rang up each sale.">
          <AddStaffForm />
        </Panel>
      )}

      <Panel title="Team">
        {staff.length === 0 ? (
          <EmptyState title="No staff yet" body="Add your first cashier above." />
        ) : (
          <ul className="divide-y divide-line">
            {staff.map((s) => (
              <li key={String(s._id)} className="flex flex-wrap items-center gap-3 py-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-mist font-display text-[15px] font-semibold">
                  {s.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{s.name}</p>
                  <p className="text-[13px] capitalize text-muted">{s.role}</p>
                </div>
                {s.active ? <StatusBadge status="success">Active</StatusBadge> : <StatusBadge status="neutral">Off</StatusBadge>}
                {canEdit && (
                  <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                    {s.active && <ResetPinForm staffId={String(s._id)} name={s.name} />}
                    <ToggleStaff staffId={String(s._id)} active={s.active} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
