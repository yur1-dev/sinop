"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { Building2, ChevronRight, Settings, Store, UserRound, Users } from "lucide-react";
import { Sheet } from "@/components/app/ui/sheet";

/** The owner's avatar at the top right: who's signed in, and the way to manage it. */
export function ProfileMenu({
  userName,
  userEmail,
  businessName,
  planLabel,
  isHq,
}: {
  userName: string;
  userEmail: string;
  businessName: string;
  planLabel: string;
  isHq: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const initial = userName.trim().slice(0, 1).toUpperCase() || "?";
  const links = [
    { href: "/app/settings/account", label: "Edit my profile", Icon: UserRound },
    { href: "/app/settings/profile", label: "Business profile", Icon: Store },
    { href: "/app/staff", label: "Staff and PINs", Icon: Users },
    { href: "/app/settings", label: "Settings and log out", Icon: Settings },
    ...(isHq ? [{ href: "/hq", label: "HQ", Icon: Building2 }] : []),
  ];
  const avatar = "inline-flex shrink-0 items-center justify-center rounded-full bg-pandan-600 font-display font-semibold text-white";

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Your account" aria-haspopup="dialog" className={`${avatar} size-11 text-[17px] transition active:scale-95`}>
        {initial}
      </button>
      {/* On the body: the header's backdrop blur would trap a fixed sheet inside the 64px bar. */}
      {open && createPortal(
      <Sheet open={open} onClose={close} title="Your account" width="max-w-md">
        <div className="flex items-center gap-4">
          <span className={`${avatar} size-14 text-[22px]`} aria-hidden>
            {initial}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold">{userName}</p>
            <p className="truncate text-[13px] text-muted">{userEmail}</p>
            <p className="truncate text-[13px] text-muted">
              {businessName} · {planLabel} plan
            </p>
          </div>
        </div>
        <ul className="mt-5 space-y-2">
          {links.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link href={href} onClick={close} className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-line px-4 text-[15px] font-semibold transition active:scale-[0.99]">
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>,
      document.body,
      )}
    </>
  );
}
