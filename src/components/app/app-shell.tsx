"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Boxes, LayoutGrid, Settings, Smartphone } from "lucide-react";
import { DEMO_SHOP } from "@/lib/demo-data";

const NAV = [
  { href: "/demo/cashier", label: "Register", Icon: LayoutGrid },
  { href: "/demo/inventory", label: "Inventory", Icon: Boxes },
  { href: "/demo/reports", label: "Reports", Icon: BarChart3 },
  { href: "/demo/owner", label: "Owner app", Icon: Smartphone },
];

/**
 * Back-office / register shell.
 * ≥1024: 88px icon rail on the left. <1024: bottom tab bar (thumb reach on phones/portrait tablets).
 */
export function AppShell({ children, title, actions }: { children: React.ReactNode; title: string; actions?: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="flex min-h-dvh bg-mist">
      <aside className="sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col items-center border-r border-line bg-paper py-4 lg:flex">
        <Link href="/design" aria-label="Sinop design system" className="mb-6 inline-flex size-12 items-center justify-center">
          <Image src="/brand/icon-light.svg" alt="" width={40} height={40} className="rounded-[10px]" />
        </Link>
        <nav aria-label="App" className="flex flex-1 flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => {
            const on = path === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition ${
                  on ? "bg-ink text-on-ink" : "text-muted hover:bg-mist hover:text-ink"
                }`}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <button type="button" aria-label="Settings" className="inline-flex size-11 items-center justify-center rounded-full text-muted hover:bg-mist">
          <Settings className="size-5" />
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-[76px] lg:pb-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate font-display text-[20px] font-semibold tracking-[-0.02em]">{title}</h1>
            <p className="truncate text-[12px] text-muted">
              {DEMO_SHOP.name} · {DEMO_SHOP.branch}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {NAV.map(({ href, label, Icon }) => {
          const on = path === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex h-[64px] flex-col items-center justify-center gap-1 text-[11px] font-semibold ${on ? "text-ink" : "text-subtle"}`}
            >
              <Icon className={`size-5 ${on ? "text-pandan-600" : ""}`} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
