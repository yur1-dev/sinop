"use client";

import { useActionState } from "react";
import { openShift } from "@/server/actions/register";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";

export function OpenShiftForm() {
  const [state, action] = useActionState(openShift, {});
  return (
    <form action={action} className="space-y-4 text-left">
      <FormMessage state={state} />
      <Field label="Starting cash in the drawer (₱)" hint="Type 0 if the drawer is empty.">
        <input name="openingCash" inputMode="decimal" data-kind="decimal" required autoFocus defaultValue="0" className={`${inputClass} tnum text-[22px]`} />
      </Field>
      <SubmitButton className="w-full">Open shift</SubmitButton>
    </form>
  );
}
