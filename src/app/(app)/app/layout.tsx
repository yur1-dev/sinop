import { requireUser } from "@/server/guards";
import { limitsFor } from "@/server/plans";
import { OfficeShell } from "@/components/app/office/office-shell";
import { Banner } from "@/components/app/ui/feedback";
import { NativeBridge } from "@/components/app/native-bridge";

export const dynamic = "force-dynamic";

export default async function OfficeLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  return (
    <OfficeShell businessName={u.business.name} planLabel={limitsFor(u.business.plan).label} userName={u.name} userEmail={u.email} isHq={u.isHq}>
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
