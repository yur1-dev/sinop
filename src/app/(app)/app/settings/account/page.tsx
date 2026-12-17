import { requireUser } from "@/server/guards";
import { AccountForm } from "@/components/app/office/account-form";

export const metadata = { title: "My profile" };

export default async function AccountPage() {
  const u = await requireUser();
  return (
    <div className="mx-auto max-w-lg">
      <AccountForm name={u.name} title={u.title} email={u.email} avatarUrl={u.avatarUrl} isOwner={u.role === "owner"} />
    </div>
  );
}
