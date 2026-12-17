import { requireUser } from "@/server/guards";
import { Avatar } from "@/components/app/ui/avatar";
import { Panel } from "@/components/app/ui/form";
import { AccountForm } from "@/components/app/office/account-form";
import { OwnerPinForm } from "@/components/app/auth/owner-pin-forms";

export const metadata = { title: "My profile" };

export default async function AccountPage() {
  const u = await requireUser();
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Avatar name={u.name} url={u.avatarUrl} className="size-16 text-[26px]" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[28px] font-semibold tracking-[-0.03em]">{u.name}</h1>
          <p className="truncate text-[14px] text-muted">{u.email}</p>
        </div>
      </div>
      <Panel title="My profile">
        <AccountForm name={u.name} title={u.title} avatarUrl={u.avatarUrl} />
      </Panel>
      {u.role === "owner" && (
        <Panel title="Owner PIN" intro="Asked on any device that is also a register.">
          <div className="max-w-sm">
            <OwnerPinForm />
          </div>
        </Panel>
      )}
    </div>
  );
}
