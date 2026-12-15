"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, Building2, Home, LayoutGrid, LogOut, MonitorSmartphone, BarChart3, Globe, History, MoreHorizontal, Settings, Ticket, UtensilsCrossed, Users } from "lucide-react";
import { logout } from "@/server/actions/auth";

/** The five links that matter most on a phone. Everything else is under More. */
const PRIMARY = ["/app", "/app/menu", "/app/online", "/app/reports"];

const NAV = [
  { href: "/app", label: "Home", Icon: Home },
  { href: "/app/menu", label: "Menu", Icon: UtensilsCrossed },
  { href: "/app/online", label: "Online", Icon: Globe },
  { href: "/app/reports", label: "Reports", Icon: BarChart3 },
  { href: "/app/stock", label: "Stock", Icon: Boxes },
  { href: "/app/vouchers", label: "Vouchers", Icon: Ticket },
  { href: "/app/activity", label: "Activity", Icon: History },
  { href: "/app/staff", label: "Staff", Icon: Users },
  { href: "/app/registers", label: "Registers", Icon: MonitorSmartphone },
  { href: "/app/settings", label: "Settings", Icon: Settings },
];

/**
 * Owner back office. ≥1024: left rail. <1024: bottom tab bar.
 * Same layout rules as the design-system AppShell, wired to real data.
 */
export function OfficeShell({
  children,
  businessName,
  planLabel,
  userName,
  isHq,
}: {
  children: React.ReactNode;
  businessName: string;
  planLabel: string;
  userName: string;
  isHq: boolean;
}) {
  const path = usePathname();
  const items = isHq ? [...NAV, { href: "/hq", label: "HQ", Icon: Building2 }] : NAV;
  const isMore = (p: string) => p === "/app/more" || (p.startsWith("/app") && !PRIMARY.some((h) => (h === "/app" ? p === "/app" : p.startsWith(h))));
  const isOn = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

  return (
    <div className="flex min-h-dvh bg-mist">
      <aside className="sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col items-center border-r border-line bg-white py-4 lg:flex">
        <Link href="/app" aria-label="Home" className="mb-6 inline-flex size-12 items-center justify-center">
          <Image src="/brand/icon-light.svg" alt="" width={40} height={40} className="rounded-[10px]" />
        </Link>
        <nav aria-label="Back office" className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {items.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isOn(href) ? "page" : undefined}
              className={`flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition ${
                isOn(href) ? "bg-ink text-white" : "text-muted hover:bg-mist hover:text-ink"
              }`}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
          <Link
            href="/pos"
            className="mt-2 flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold text-pandan-600 transition hover:bg-pandan-50"
          >
            <LayoutGrid className="size-5" aria-hidden />
            Register
          </Link>
        </nav>
        <form action={logout}>
          <button type="submit" aria-label="Log out" className="inline-flex size-11 items-center justify-center rounded-full text-muted transition hover:bg-mist hover:text-ink">
            <LogOut className="size-5" />
          </button>
        </form>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-[76px] lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="min-w-0">
            <p className="truncate font-display text-[18px] font-semibold tracking-[-0.02em]">{businessName}</p>
            <p className="truncate text-[12px] text-muted">
              {userName} · {planLabel} plan
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 lg:hidden">
            <form action={logout}>
              <button type="submit" aria-label="Log out" className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-white text-muted">
                <LogOut className="size-5" />
              </button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>

      <nav
        aria-label="Back office"
        className="no-scrollbar fixed inset-x-0 bottom-0 z-40 flex h-[76px] items-stretch overflow-x-auto border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      >
        {[...items.filter((i) => PRIMARY.includes(i.href)), { href: "/pos", label: "Register", Icon: LayoutGrid }, { href: "/app/more", label: "More", Icon: MoreHorizontal }].map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href !== "/pos" && (href === "/app/more" ? isMore(path) : isOn(href)) ? "page" : undefined}
            className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              href !== "/pos" && (href === "/app/more" ? isMore(path) : isOn(href)) ? "text-ink" : "text-muted"
            }`}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
