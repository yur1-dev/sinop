"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SinopMark } from "@/components/app/ui/sinop-mark";
import { ArrowLeft, BarChart3, Boxes, Building2, Globe, Home, LayoutGrid, Settings, UtensilsCrossed } from "lucide-react";
import { ProfileMenu } from "@/components/app/office/profile-menu";
import { useT } from "@/components/app/lang-provider";
import type { Key } from "@/lib/i18n";

/** The few things you open all day. Everything else lives under Settings. */
const NAV: { href: string; label: Key; Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }[] = [
  { href: "/app", label: "nav.home", Icon: SinopMark },
  { href: "/app/menu", label: "nav.menu", Icon: UtensilsCrossed },
  { href: "/app/online", label: "nav.online", Icon: Globe },
  { href: "/app/reports", label: "nav.reports", Icon: BarChart3 },
  { href: "/app/stock", label: "nav.stock", Icon: Boxes },
];
/** Phones have less room: Online moves into Settings there. */
const PILL = ["/app", "/app/menu", "/app/reports", "/app/stock"];
/** Pages that belong to the Settings hub. */
const SETTINGS_PAGES = ["/app/settings", "/app/staff", "/app/registers", "/app/vouchers", "/app/activity", "/app/billing"];

/**
 * Owner back office. ≥1024: left rail. <1024: floating pill at the bottom.
 */
const TAB_PAGES = ["/app", "/app/menu", "/app/online", "/app/reports", "/app/stock", "/app/settings"];

export function OfficeShell({
  children,
  businessName,
  planLabel,
  userName,
  avatarUrl,
  userEmail,
  isHq,
  notice,
}: {
  children: React.ReactNode;
  businessName: string;
  planLabel: string;
  userName: string;
  avatarUrl: string;
  userEmail: string;
  isHq: boolean;
  notice: string;
}) {
  const current = usePathname();
  const t = useT();
  // Light up the tapped tab straight away; the page itself follows when the server answers.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [current]);
  const path = pending ?? current;

  // Fetch every tab before it's tapped, and again as each copy expires, so switching doesn't wait on the server.
  const router = useRouter();
  useEffect(() => {
    const warm = () => {
      if (document.hidden || !navigator.onLine) return;
      for (const href of TAB_PAGES) router.prefetch(href);
    };
    const soon = setTimeout(warm, 400);
    const every = setInterval(warm, 15_000);
    document.addEventListener("visibilitychange", warm);
    return () => {
      clearTimeout(soon);
      clearInterval(every);
      document.removeEventListener("visibilitychange", warm);
    };
  }, [current, router]);
  const isOn = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  const inSettings = SETTINGS_PAGES.some((p) => path.startsWith(p));
  const subPage = inSettings && !path.startsWith("/app/settings");
  const subPageOfSettings = path.startsWith("/app/settings/") ;
  const rail: { href: string; label: string; Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }[] = [
    ...NAV.map((n) => ({ ...n, label: t(n.label) })),
    { href: "/app/settings", label: t("nav.settings"), Icon: Settings },
    ...(isHq ? [{ href: "/hq", label: "HQ", Icon: Building2 }] : []),
  ];
  // One highlight that slides under whichever tab is on.
  const dot = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = dot.current;
    if (!el) return;
    const place = () => {
      const tab = el.parentElement?.querySelector<HTMLElement>('[aria-current="page"]');
      el.style.opacity = tab ? "1" : "0";
      if (tab) Object.assign(el.style, { width: `${tab.offsetWidth}px`, translate: `${tab.offsetLeft}px 0` });
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  });
  const railOn = (href: string) => (href === "/app/settings" ? inSettings : isOn(href));

  return (
    <div className="flex min-h-dvh bg-mist">
      <aside className="sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col items-center border-r border-line bg-paper py-4 lg:flex">
        <nav aria-label="Back office" className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {rail.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setPending(href)}
              aria-current={railOn(href) ? "page" : undefined}
              className={`flex w-[72px] flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-semibold transition ${
                railOn(href) ? "bg-ink text-on-ink" : "text-muted hover:bg-mist hover:text-ink"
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
            {t("nav.register")}
          </Link>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col pb-[104px] lg:pb-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur-xl sm:px-6">
          <Link href="/app" aria-label="Sinop home" className="inline-flex min-h-11 items-center">
            <Image src="/brand/lockup-light.svg" alt="Sinop" width={90} height={26} priority className="on-light" />
            <Image src="/brand/lockup-dark.svg" alt="Sinop" width={90} height={26} priority className="on-dark" />
          </Link>
          <ProfileMenu avatarUrl={avatarUrl} userName={userName} userEmail={userEmail} businessName={businessName} planLabel={planLabel} isHq={isHq} />
        </header>
        {notice && !path.startsWith("/app/billing") && (
          <Link href="/app/billing" className="flex min-h-11 flex-wrap items-center justify-center gap-x-2 bg-pandan-50 px-4 py-2 text-center text-[13px] font-semibold text-pandan-700">
            {notice} <span className="underline">See plans</span>
          </Link>
        )}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {(subPage || subPageOfSettings) && (
            <Link href="/app/settings" className="-mt-2 mb-4 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-muted transition hover:text-ink">
              <ArrowLeft className="size-4" aria-hidden /> Settings
            </Link>
          )}
          {children}
        </main>
      </div>

      {/* Phones and tablets: a floating pill, icons only, so it barely covers the page. The active tab shows its name. */}
      <nav aria-label="Back office" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto flex max-w-[480px] items-center gap-2 px-3">
          <div className="pointer-events-auto relative flex h-16 min-w-0 flex-1 items-center justify-between rounded-full glass-nav p-1.5">
            <span ref={dot} aria-hidden className="absolute left-0 top-1.5 h-[52px] rounded-full bg-white/15 opacity-0 transition-[translate,width,opacity] duration-300 ease-out-soft" />
            {[...NAV.filter((i) => PILL.includes(i.href)), { href: "/pos", label: "nav.register" as Key, Icon: LayoutGrid }].map(({ href, label: key, Icon }) => {
              const label = t(key);
              const on = href !== "/pos" && isOn(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => href !== "/pos" && setPending(href)}
                  aria-label={label}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                    on ? "text-white" : "text-white/60 hover:text-white"
                  }`}
                >
                  <Icon className="size-[21px] shrink-0" aria-hidden />
                  <span className="max-w-full truncate">{label}</span>
                </Link>
              );
            })}
          </div>
          <Link
            href="/app/settings"
            onClick={() => setPending("/app/settings")}
            aria-label={t("nav.settings")}
            aria-current={inSettings || isOn("/app/online") ? "page" : undefined}
            className={`pointer-events-auto inline-flex size-16 shrink-0 flex-col gap-0.5 text-[10px] font-semibold items-center justify-center rounded-full transition ${
              inSettings || isOn("/app/online") ? "bg-pandan-600 text-white ring-1 ring-white/20" : "glass-nav text-white"
            }`}
          >
            <Settings className="size-[22px]" aria-hidden />
            {t("nav.settings") === "Settings" ? "Settings" : "Setting"}
          </Link>
        </div>
      </nav>
    </div>
  );
}
