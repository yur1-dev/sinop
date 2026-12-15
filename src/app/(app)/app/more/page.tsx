import Link from "next/link";
import { Boxes, Building2, History, MonitorSmartphone, Settings, Ticket, Users } from "lucide-react";
import { requireUser } from "@/server/guards";

export const metadata = { title: "More" };

const LINKS = [
  { href: "/app/stock", label: "Stock", note: "Ingredients and recipes", Icon: Boxes },
  { href: "/app/vouchers", label: "Vouchers", note: "Promo codes", Icon: Ticket },
  { href: "/app/activity", label: "Activity", note: "Who did what", Icon: History },
  { href: "/app/staff", label: "Staff", note: "Cashiers and PINs", Icon: Users },
  { href: "/app/registers", label: "Registers", note: "Tablets and phones", Icon: MonitorSmartphone },
  { href: "/app/settings", label: "Settings", note: "Business details", Icon: Settings },
];

export default async function MorePage() {
  const u = await requireUser();
  const links = u.isHq ? [...LINKS, { href: "/hq", label: "HQ", note: "Sinop staff only", Icon: Building2 }] : LINKS;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">More</h1>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map(({ href, label, note, Icon }) => (
          <li key={href}>
            <Link href={href} className="flex min-h-16 items-center gap-4 rounded-2xl border border-line bg-white p-4 transition active:scale-[0.99]">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-mist"><Icon className="size-5" aria-hidden /></span>
              <span><span className="block text-[16px] font-semibold">{label}</span><span className="block text-[13px] text-muted">{note}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
