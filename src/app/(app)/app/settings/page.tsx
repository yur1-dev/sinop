import Link from "next/link";
import { Building2, ChevronRight, CreditCard, Globe, History, LogOut, MonitorSmartphone, Store, Ticket, UserRound, Users } from "lucide-react";
import { requireUser } from "@/server/guards";
import { logout } from "@/server/actions/auth";
import { Panel, SubmitButton } from "@/components/app/ui/form";
import { AppDownload } from "@/components/app/office/app-download";
import { ThemeToggle } from "@/components/app/office/theme-toggle";
import { LanguageToggle } from "@/components/app/office/language-toggle";
import { hasDemoData } from "@/server/demo-data";
import { DemoPanel } from "@/components/app/office/demo-panel";
import { getT } from "@/server/lang";
import { FingerprintSetting } from "@/components/app/auth/fingerprint";
import { OwnerPinForm } from "@/components/app/auth/owner-pin-forms";

export const metadata = { title: "Settings" };

const LINKS = [
  { href: "/app/settings/account", label: "My profile", note: "Your name and owner PIN", Icon: UserRound },
  { href: "/app/billing", label: "Plan and billing", note: "Trial, upgrade and payments", Icon: CreditCard },
  { href: "/app/settings/profile", label: "Business profile", note: "Name, address, TIN, phone", Icon: Store },
  { href: "/app/staff", label: "Staff", note: "Cashiers and PINs", Icon: Users },
  { href: "/app/registers", label: "Registers", note: "Tablets and phones", Icon: MonitorSmartphone },
  { href: "/app/online", label: "Online menu", note: "Your public page and orders", Icon: Globe },
  { href: "/app/vouchers", label: "Vouchers", note: "Promo codes", Icon: Ticket },
  { href: "/app/activity", label: "Activity", note: "History of who did what", Icon: History },
];

export default async function SettingsPage() {
  const u = await requireUser();
  const t = await getT();
  const links = u.isHq ? [...LINKS, { href: "/hq", label: "HQ", note: "Sinop staff only", Icon: Building2 }] : LINKS;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-[28px] font-semibold tracking-[-0.03em]">Settings</h1>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {links.map(({ href, label, note, Icon }) => (
          <li key={href}>
            <Link href={href} prefetch className="flex min-h-[72px] items-center gap-4 rounded-2xl border border-line bg-paper p-4 transition hover:border-ink/20 active:scale-[0.99]">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-mist">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold">{label}</span>
                <span className="block truncate text-[13px] text-muted">{note}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {u.isHq && u.role === "owner" && (
        <Panel title="Demo data" intro="Fills this shop with a sample menu and a week of pretend sales. Remove it before real selling.">
          <DemoPanel loaded={await hasDemoData(u.businessId)} />
        </Panel>
      )}
      <Panel title="Owner PIN" intro="Asked on any device that is also a register, so staff can't open your account.">
        <div className="max-w-sm">
          <OwnerPinForm />
        </div>
        <FingerprintSetting />
      </Panel>
      <Panel title={t("settings.appearance")} intro={t("settings.appearance.intro")}>
        <ThemeToggle />
      </Panel>
      <Panel title={t("settings.language")} intro={t("settings.language.intro")}>
        <LanguageToggle />
      </Panel>
      <Panel title="Get the app">
        <AppDownload />
      </Panel>
      <form action={logout}>
        <SubmitButton variant="ghost" size="lg" className="w-full">
          <LogOut className="size-4" aria-hidden /> Log out
        </SubmitButton>
      </form>
    </div>
  );
}
