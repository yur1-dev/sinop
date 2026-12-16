import { requireUser } from "@/server/guards";
import { db, oid, type BusinessDoc } from "@/server/models";
import { Panel } from "@/components/app/ui/form";
import { ProfileForm } from "@/components/app/office/profile-form";
import { AppDownload } from "@/components/app/office/app-download";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const u = await requireUser();
  const { Business } = await db();
  const b = await Business.findById(oid(u.businessId)).lean<BusinessDoc>();
  if (!b) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Settings</h1>
        <p className="mt-1 text-[15px] text-muted">These details print on your receipts.</p>
      </div>
      <Panel title="Business details">
        <ProfileForm
          readOnly={u.role !== "owner" || u.business.status !== "active"}
          initial={{
            name: b.name,
            registeredName: b.profile?.registeredName ?? "",
            tin: b.profile?.tin ?? "",
            address: b.profile?.address ?? "",
            phone: b.profile?.phone ?? "",
            vatRegistered: !!b.profile?.vatRegistered,
          }}
        />
      </Panel>
      <Panel title="Get the app">
        <AppDownload />
      </Panel>
      <Panel title="Your online menu link" intro="Coming soon: customers will see your menu here.">
        <p className="rounded-xl bg-mist px-4 py-3 font-mono text-[14px]">{b.slug}.sinop.ph</p>
      </Panel>
    </div>
  );
}
