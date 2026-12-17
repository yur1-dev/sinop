"use client";

import { useActionState } from "react";
import { saveOwnerPin, unlockOwner } from "@/server/actions/owner-pin";
import { FormMessage, SubmitButton } from "@/components/app/ui/form";
import { PinBoxes } from "@/components/app/auth/pin-boxes";

export function UnlockForm({ next }: { next: string }) {
  const [state, action] = useActionState(unlockOwner, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <PinBoxes name="pin" label="Owner PIN" autoFocus submitWhenFull />
      <SubmitButton className="w-full">Unlock</SubmitButton>
    </form>
  );
}

export function OwnerPinForm({ next }: { next?: string }) {
  const [state, action] = useActionState(saveOwnerPin, {});
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <FormMessage state={state} />
      <PinBoxes name="pin" label="New 4-digit PIN" />
      <PinBoxes name="confirm" label="Type it again" />
      <SubmitButton className="w-full">Save PIN</SubmitButton>
    </form>
  );
}
