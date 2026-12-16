"use client";

import { useActionState } from "react";
import { updateBusinessProfile } from "@/server/actions/business";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { PhoneField } from "@/components/app/ui/phone-field";

type Profile = { name: string; registeredName: string; tin: string; address: string; phone: string; vatRegistered: boolean };

export function ProfileForm({ initial, readOnly }: { initial: Profile; readOnly: boolean }) {
  const [state, action] = useActionState(updateBusinessProfile, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <fieldset disabled={readOnly} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Business name" hint="What customers call you.">
          <input name="name" required maxLength={80} defaultValue={initial.name} className={inputClass} />
        </Field>
        <Field label="Registered name" hint="As on your BIR certificate.">
          <input name="registeredName" maxLength={120} defaultValue={initial.registeredName} className={inputClass} />
        </Field>
        <Field label="TIN" hint="123-456-789-000">
          <input name="tin" data-kind="tin" maxLength={20} inputMode="numeric" defaultValue={initial.tin} className={inputClass} />
        </Field>
        <Field label="Phone">
          <PhoneField name="phone" defaultValue={initial.phone} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Address">
            <input name="address" maxLength={240} autoComplete="street-address" defaultValue={initial.address} className={inputClass} />
          </Field>
        </div>
        <label className="flex min-h-11 items-center gap-3 text-[15px] sm:col-span-2">
          <input type="checkbox" name="vatRegistered" defaultChecked={initial.vatRegistered} className="size-5 accent-[#0F7A65]" />
          VAT-registered business
        </label>
      </fieldset>
      {!readOnly && <SubmitButton size="md">Save</SubmitButton>}
    </form>
  );
}
