"use client";

import { useActionState } from "react";
import { updateMyName } from "@/server/actions/account";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";

export function AccountForm({ name }: { name: string }) {
  const [state, action] = useActionState(updateMyName, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <Field label="Your name" hint="Shown on the register and receipts.">
        <input name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
      </Field>
      <SubmitButton size="lg" className="w-full sm:w-auto">
        Save
      </SubmitButton>
    </form>
  );
}
