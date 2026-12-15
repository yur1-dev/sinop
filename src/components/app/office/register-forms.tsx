"use client";

import { useActionState } from "react";
import { createRegister } from "@/server/actions/registers";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";

export function AddRegisterForm() {
  const [state, action] = useActionState(createRegister, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label="Name">
            <input name="name" required maxLength={40} placeholder="Register 2" className={inputClass} />
          </Field>
        </div>
        <SubmitButton size="lg">Add register</SubmitButton>
      </div>
    </form>
  );
}
