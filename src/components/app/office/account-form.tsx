"use client";

import { useActionState } from "react";
import { updateMyProfile } from "@/server/actions/account";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { ImageField } from "@/components/app/ui/image-field";

export function AccountForm({ name, title, avatarUrl }: { name: string; title: string; avatarUrl: string }) {
  const [state, action] = useActionState(updateMyProfile, {});
  return (
    <form action={action} className="space-y-4">
      <FormMessage state={state} />
      <ImageField name="photo" label="Photo" shape="circle" current={avatarUrl} />
      <Field label="Your name" hint="Shown on the register and receipts.">
        <input name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Job title" hint="For example: Founder, Head barista. Leave empty to show Owner.">
        <input name="title" defaultValue={title} maxLength={40} className={inputClass} />
      </Field>
      <SubmitButton size="lg" className="w-full sm:w-auto">
        Save
      </SubmitButton>
    </form>
  );
}
