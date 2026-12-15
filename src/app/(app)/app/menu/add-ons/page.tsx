import { requireUser } from "@/server/guards";
import { getMenu } from "@/server/menu";
import { AddonsEditor } from "@/components/app/menu/addons-editor";

export const metadata = { title: "Add-ons" };

export default async function AddonsPage() {
  const u = await requireUser();
  const menu = await getMenu(u.businessId);
  const usage: Record<string, number> = {};
  for (const i of menu.items) for (const g of i.optionGroupIds) usage[g] = (usage[g] ?? 0) + 1;
  return <AddonsEditor groups={menu.groups} usage={usage} canEdit={u.business.status === "active"} />;
}
