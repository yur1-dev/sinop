"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LayoutDashboard, Lock, Power } from "lucide-react";
import { closeShift } from "@/server/actions/register";
import { useOfflineQueue } from "./use-offline-queue";
import { Banner } from "@/components/app/ui/feedback";
import { lockRegister } from "@/server/actions/pos";
import { buttonClass, Button } from "@/components/app/ui/button";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { Sheet } from "@/components/app/ui/sheet";
import { SalesButton } from "./sales-sheet";
import { PrinterButton } from "./printer-sheet";

const timeText = (iso: string) =>
  new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** Top bar of the register: who is signed in, the open shift, close shift, lock. */
export function RegisterBar({
  business,
  registerName,
  staffName,
  shiftSince,
  registerId,
  isOwner,
}: {
  business: string;
  registerName: string;
  staffName: string;
  shiftSince: string;
  registerId: string;
  isOwner: boolean;
}) {
  const [closing, setClosing] = useState(false);
  const queue = useOfflineQueue(registerId);
  return (
    <>
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-paper/90 px-3 backdrop-blur-xl sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Image src="/brand/icon-light.svg" alt="Sinop" width={36} height={36} className="hidden shrink-0 rounded-[9px] min-[440px]:block" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[18px] font-semibold leading-tight tracking-[-0.02em]">{business}</h1>
          <p className="truncate text-[12px] text-muted">
            {registerName} · {staffName} · shift since {timeText(shiftSince)}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {isOwner && (
          <Link href="/app" aria-label="Back office" className={buttonClass("ghost", "md", "min-h-11")}>
            <LayoutDashboard className="size-4" aria-hidden /> <span className="hidden sm:inline">Back office</span>
          </Link>
        )}
        <SalesButton />
        <PrinterButton />
        <Button variant="ghost" size="md" onClick={() => setClosing(true)} className="min-h-11">
          <Power className="size-4" aria-hidden /> <span className="hidden sm:inline">Close shift</span>
        </Button>
        <form action={lockRegister} onSubmit={() => navigator.serviceWorker?.controller?.postMessage("clear-pages")}>
          <SubmitButton variant="ghost" size="md" className="min-h-11">
            <Lock className="size-4" aria-hidden /> <span className="hidden sm:inline">Lock</span>
          </SubmitButton>
        </form>
      </div>
    </header>
    {/* Outside the header: its backdrop-blur would otherwise trap this fixed sheet inside the 64px bar. */}
    <Sheet open={closing} onClose={() => setClosing(false)} title="Close shift" subtitle="Count the drawer and type what's in it.">
      {closing && (queue.items.length > 0 ? (
        <Banner status="warning" title={`${queue.items.length} sale${queue.items.length === 1 ? "" : "s"} not sent yet`}>
          Get back online and let them send (or review the refused ones) before closing the shift, so the drawer count matches.
        </Banner>
      ) : (
        <CloseShiftForm />
      ))}
    </Sheet>
    </>
  );
}

function CloseShiftForm() {
  const [state, action] = useActionState(closeShift, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Cash in the drawer now (₱)" hint="Count all the cash, including the starting cash. The expected amount is shown after you close.">
        <input name="countedCash" inputMode="decimal" data-kind="decimal" required autoFocus placeholder="0.00" className={`${inputClass} tnum text-[22px]`} />
      </Field>
      <SubmitButton className="w-full">Close shift</SubmitButton>
    </form>
  );
}
