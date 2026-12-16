"use client";

import { useActionState } from "react";
import { saveOwnerPin, unlockOwner } from "@/server/actions/owner-pin";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";

function PinInput({ name, autoFocus }: { name: string; autoFocus?: boolean }) {
  return (
    <input
      name={name}
      type="password"
      inputMode="numeric"
      data-kind="digits"
      pattern="\d{4,6}"
      maxLength={6}
      autoComplete="off"
      required
      autoFocus={autoFocus}
      className={`${inputClass} tnum text-center text-[24px] tracking-[0.4em]`}
    />
  );
}

export function UnlockForm({ next }: { next: string }) {
  const [state, action] = useActionState(unlockOwner, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <Field label="Owner PIN">
        <PinInput name="pin" autoFocus />
      </Field>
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
      <Field label="New owner PIN" hint="4 to 6 digits. Don't share it with staff.">
        <PinInput name="pin" />
      </Field>
      <Field label="Type it again">
        <PinInput name="confirm" />
      </Field>
      <SubmitButton className="w-full">Save PIN</SubmitButton>
    </form>
  );
}
