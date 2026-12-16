import { requireUser } from "@/server/guards";
import { db, oid, type BusinessDoc } from "@/server/models";
import { Panel } from "@/components/app/ui/form";
import { ProfileForm } from "@/components/app/office/profile-form";

export const metadata = { title: "Business profile" };

export default async function ProfilePage() {
  const u = await requireUser();
  const { Business } = await db();
  const b = await Business.findById(oid(u.businessId)).lean<BusinessDoc>();
  if (!b) return null;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Business profile</h1>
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
      <Panel title="Your online menu link" intro="Customers see your menu here.">
        <p className="rounded-xl bg-mist px-4 py-3 font-mono text-[14px] break-all">{`/m/${b.slug}`}</p>
      </Panel>
    </div>
  );
}
