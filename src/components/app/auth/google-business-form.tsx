"use client";

import Link from "next/link";
import { useActionState } from "react";
import { completeGoogleSignup } from "@/server/actions/auth";
import { Field, FormMessage, inputClass, Select, SubmitButton } from "@/components/app/ui/form";

/** Step 2 for Google sign-ups: business details only. No password to make. */
export function GoogleBusinessForm({ email, name }: { email: string; name: string }) {
  const [state, action] = useActionState(completeGoogleSignup, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em]">Set up your business</h1>
        <p className="mt-1 text-[14px] text-muted">
          Signed in with Google as <span className="font-medium text-ink">{email}</span>. Last step.
        </p>
      </div>
      <FormMessage state={state} />
      <Field label="Business name">
        <input name="businessName" defaultValue={state.fields?.businessName} required maxLength={80} autoComplete="organization" className={inputClass} placeholder="Kape ni Ate" />
      </Field>
      <Field label="Type of business">
        <Select name="type" key={state.fields?.type} defaultValue={state.fields?.type || "cafe"}>
          <option value="cafe">Café / coffee shop</option>
          <option value="restaurant">Restaurant / carinderia</option>
          <option value="kiosk">Milk tea / food kiosk</option>
          <option value="bakery">Bakery</option>
          <option value="retail">Retail store</option>
          <option value="other">Other</option>
        </Select>
      </Field>
      <Field label="Your name">
        <input name="name" defaultValue={state.fields?.name ?? name} required maxLength={80} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Business phone" hint="Optional. Shows on receipts and your online menu.">
        <input name="phone" data-kind="phone" defaultValue={state.fields?.phone} type="tel" maxLength={20} autoComplete="tel" inputMode="tel" className={inputClass} placeholder="09XX XXX XXXX" />
      </Field>
      <SubmitButton className="w-full">Create my business</SubmitButton>
      <p className="text-center text-[13px] text-muted">
        Starter is free forever: 1 register, 2 staff, 50 items.{" "}
        <Link href="/login" className="font-semibold text-pandan-600 underline-offset-4 hover:underline">
          Cancel
        </Link>
      </p>
    </form>
  );
}
