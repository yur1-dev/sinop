import { MonitorSmartphone } from "lucide-react";
import { requireUser } from "@/server/guards";
import { db, oid, type RegisterDoc } from "@/server/models";
import { fmtLimit, limitsFor } from "@/server/plans";
import { getDevice } from "@/server/session";
import { pairThisDevice, unpairRegister } from "@/server/actions/registers";
import { Panel, SubmitButton } from "@/components/app/ui/form";
import { StatusBadge } from "@/components/app/ui/feedback";
import { AddRegisterForm } from "@/components/app/office/register-forms";

export const metadata = { title: "Registers" };

const fmt = (d: Date | null) =>
  d ? new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(d) : "—";

export default async function RegistersPage() {
  const u = await requireUser();
  const { Register } = await db();
  const [registers, here] = await Promise.all([
    Register.find({ businessId: oid(u.businessId) }).sort({ createdAt: 1 }).lean<RegisterDoc[]>(),
    getDevice(),
  ]);
  const limits = limitsFor(u.business.plan);
  const canEdit = u.role === "owner" && u.business.status === "active";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Registers</h1>
        <p className="mt-1 text-[15px] text-muted">
          A register is a tablet or phone at your counter. Open this page on that device and tap &ldquo;Use this device&rdquo;.{" "}
          {registers.length} of {fmtLimit(limits.registers)} on your {limits.label} plan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {registers.map((r) => {
          const id = String(r._id);
          const isHere = here?.registerId === id;
          return (
            <Panel key={id}>
              <div className="flex items-start gap-3">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-mist">
                  <MonitorSmartphone className="size-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[17px] font-semibold">{r.name}</p>
                  <p className="text-[13px] text-muted">Last used {fmt(r.lastSeenAt)}</p>
                </div>
                {isHere ? (
                  <StatusBadge status="success">This device</StatusBadge>
                ) : r.pairedAt ? (
                  <StatusBadge status="info">Paired</StatusBadge>
                ) : (
                  <StatusBadge status="neutral">Not set up</StatusBadge>
                )}
              </div>
              {canEdit && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {!isHere && (
                    <form action={pairThisDevice}>
                      <input type="hidden" name="registerId" value={id} />
                      <SubmitButton size="md">Use this device</SubmitButton>
                    </form>
                  )}
                  {r.pairedAt && (
                    <form action={unpairRegister}>
                      <input type="hidden" name="registerId" value={id} />
                      <SubmitButton size="md" variant="ghost">
                        Unpair
                      </SubmitButton>
                    </form>
                  )}
                </div>
              )}
            </Panel>
          );
        })}
      </div>

      {canEdit && registers.length < limits.registers && (
        <Panel title="Add a register">
          <AddRegisterForm />
        </Panel>
      )}
      <p className="text-[13px] text-muted">
        Lost a tablet? Tap Unpair. It stops working right away, and anyone signed in on it is logged out.
      </p>
    </div>
  );
}
