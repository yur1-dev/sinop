"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { Building2, ChevronRight, LogOut, Store, UserRound, Users } from "lucide-react";
import { logout } from "@/server/actions/auth";
import { SubmitButton } from "@/components/app/ui/form";
import { PlanBadge } from "@/components/app/ui/plan-badge";
import { Avatar } from "@/components/app/ui/avatar";
import { Sheet } from "@/components/app/ui/sheet";

/** The owner's avatar at the top right: who's signed in, and the way to manage it. */
export function ProfileMenu({
  userName,
  avatarUrl,
  userEmail,
  businessName,
  planLabel,
  isHq,
}: {
  userName: string;
  avatarUrl: string;
  userEmail: string;
  businessName: string;
  planLabel: string;
  isHq: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const links = [
    { href: "/app/settings/account", label: "Edit my profile", Icon: UserRound },
    { href: "/app/settings/profile", label: "Business profile", Icon: Store },
    { href: "/app/staff", label: "Staff and PINs", Icon: Users },
    ...(isHq ? [{ href: "/hq", label: "HQ", Icon: Building2 }] : []),
  ];

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Your account" aria-haspopup="dialog" className="rounded-full transition active:scale-95">
        <Avatar name={userName} url={avatarUrl} />
      </button>
      {/* On the body: the header's backdrop blur would trap a fixed sheet inside the 64px bar. */}
      {open && createPortal(
      <Sheet open={open} onClose={close} title="Your account" width="max-w-md">
        <div className="flex items-center gap-4">
          <Avatar name={userName} url={avatarUrl} className="size-14 text-[22px]" />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-semibold">{userName}</p>
            <p className="truncate text-[13px] text-muted">{userEmail}</p>
            <p className="mt-1.5 flex items-center gap-2 text-[13px] text-muted">
              <PlanBadge label={planLabel} />
              <span className="truncate">{businessName}</span>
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
        <form action={logout} className="mt-3">
          <SubmitButton variant="ghost" size="lg" className="w-full">
            <LogOut className="size-4" aria-hidden /> Log out
          </SubmitButton>
        </form>
      </Sheet>,
      document.body,
      )}
    </>
  );
}
