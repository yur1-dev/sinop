"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signup } from "@/server/actions/auth";
import { GoogleButton } from "@/components/app/auth/google-button";
import { Field, FormMessage, inputClass, Select, SubmitButton } from "@/components/app/ui/form";

export function SignupForm({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const [state, action] = useActionState(signup, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em]">Start free</h1>
        <p className="mt-1 text-[14px] text-muted">Starter is free forever: 1 register, 2 staff, 50 items.</p>
      </div>
      <FormMessage state={state} />
      {googleEnabled && <GoogleButton label="Sign up with Google" />}
      <Field label="Business name">
        <input name="businessName" defaultValue={state.fields?.businessName} required maxLength={80} autoComplete="organization" className={inputClass} />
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
        <input name="name" defaultValue={state.fields?.name} required maxLength={80} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="Email">
        <input name="email" defaultValue={state.fields?.email} type="email" required autoComplete="email" inputMode="email" className={inputClass} />
      </Field>
      <Field label="Password" hint="At least 10 characters.">
        <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputClass} />
      </Field>
      <SubmitButton className="w-full">Create account</SubmitButton>
      <p className="text-center text-[14px] text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-pandan-600 underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
