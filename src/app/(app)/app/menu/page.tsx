import { requireUser } from "@/server/guards";
import { getMenu } from "@/server/menu";
import { limitsFor } from "@/server/plans";
import { MenuEditor } from "@/components/app/menu/menu-editor";

export const metadata = { title: "Menu" };

export default async function MenuPage() {
  const u = await requireUser();
  const menu = await getMenu(u.businessId);
  const limits = limitsFor(u.business.plan);
  return (
    <MenuEditor
      menu={menu}
      itemLimit={Number.isFinite(limits.items) ? limits.items : null}
      planLabel={limits.label}
      canEdit={u.business.status === "active"}
    />
  );
}
