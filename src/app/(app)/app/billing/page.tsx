import { requireUser } from "@/server/guards";
import { db, type BusinessDoc } from "@/server/models";
import { limitsFor } from "@/server/plans";
import { GRACE_DAYS, TRIAL_DAYS } from "@/server/plan-state";
import { startTrial } from "@/server/actions/billing";
import { plans } from "@/lib/site-config";
import { Panel, SubmitButton } from "@/components/app/ui/form";
import { UpgradeForm, type PlanChoice } from "@/components/app/office/upgrade-form";

export const metadata = { title: "Plan and billing" };
export const dynamic = "force-dynamic";

const date = (d: Date) => new Intl.DateTimeFormat("en-PH", { dateStyle: "long", timeZone: "Asia/Manila" }).format(d);

export default async function BillingPage() {
  const u = await requireUser();
  const { Business } = await db();
  const b = await Business.findById(u.businessId).lean<BusinessDoc>();
  const { source, endsAt } = u.business;
  const canTrial = !b?.trialEndsAt && b?.plan === "starter";
  const choices: PlanChoice[] = plans
    .filter((p) => p.id !== "starter")
    .map((p) => ({ id: p.id as PlanChoice["id"], name: p.name, weekly: p.weekly, monthly: p.monthly, features: p.id === "pro" ? ["5 registers, unlimited staff", "Everything in Growth", "Priority support + quarterly visit"] : p.features }));
  const status =
    source === "trial"
      ? `Free trial. Ends ${date(endsAt!)}.`
      : source === "paid"
        ? endsAt
          ? `Paid until ${date(endsAt)}. You have ${GRACE_DAYS} extra days if you renew late.`
          : "Active."
        : "Free forever.";

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Plan and billing</h1>
      <Panel title={`${limitsFor(u.business.plan).label} plan`} intro={status}>
        {canTrial && (
          <form action={startTrial}>
            <p className="mb-3 text-[15px]">Try Growth free for {TRIAL_DAYS} days. No card needed.</p>
            <SubmitButton size="lg">Start free trial</SubmitButton>
          </form>
        )}
        {source !== "paid" && !canTrial && (
          <p className="text-[14px] text-muted">
            {source === "trial" ? "When the trial ends you move to Starter." : "You are on Starter."} Your data is kept. Only your first register and first {limitsFor("starter").staff} staff can sign in, and reports show {limitsFor("starter").reportDays} days.
          </p>
        )}
      </Panel>
      {b?.upgradeRequest?.plan && (
        <p role="status" className="rounded-2xl bg-pandan-50 px-4 py-3 text-[14px] text-pandan-700">
          Your {limitsFor(b.upgradeRequest.plan).label} request from {date(b.upgradeRequest.at)} is waiting for us to confirm.
        </p>
      )}
      {u.role === "owner" && <UpgradeForm choices={choices} payTo={process.env.SINOP_PAY_GCASH ?? ""} />}
    </div>
  );
}
