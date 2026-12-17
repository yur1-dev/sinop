import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { OfficeShell } from "@/components/app/office/office-shell";
import { Banner } from "@/components/app/ui/feedback";
import { NativeBridge } from "@/components/app/native-bridge";

export const dynamic = "force-dynamic";

export default async function OfficeLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const { source, daysLeft } = u.business;
  const left = `${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
  const notice = source === "trial" ? `Free Growth trial: ${left} left.` : source === "paid" && daysLeft !== null && daysLeft <= 5 ? (daysLeft === 0 ? "Your plan has ended. Renew now to keep it." : `Your plan ends in ${left}.`) : "";
  return (
    <OfficeShell businessName={u.business.name} planLabel={limitsFor(u.business.plan).label} notice={notice} userName={u.name} avatarUrl={u.avatarUrl} userEmail={u.email} isHq={u.isHq}>
      {u.business.status !== "active" && (
        <div className="mb-6">
          <Banner status="warning" title="Your account is on hold">
            You can still see your data, but changes are paused. Message Sinop support to sort it out.
          </Banner>
        </div>
      )}
      <NativeBridge />
      {children}
    </OfficeShell>
  );
}
