"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/server/actions/auth";
import { GoogleButton } from "@/components/app/auth/google-button";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";

const ERRORS: Record<string, string> = {
  google_off: "Google sign-in isn't set up yet. Use your email and password.",
  google_busy: "Too many tries. Wait a few minutes, then try again.",
  google_cancelled: "Google sign-in was cancelled.",
  google_failed: "Google sign-in didn't work. Please try again.",
  google_unverified: "Google says that email isn't verified. Verify it with Google, then try again.",
  google_conflict: "That email is linked to a different Google account. Sign in with the right Google account, or use your password.",
};

export function LoginForm({ googleEnabled = false, error }: { googleEnabled?: boolean; error?: string }) {
  const [state, action] = useActionState(login, {});
  return (
    <form action={action} className="space-y-5">
      <div>
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em]">Welcome back</h1>
        <p className="mt-1 text-[14px] text-muted">Owner and manager login. Cashiers use their PIN on the register.</p>
      </div>
      <FormMessage state={state.error || state.message ? state : { error: error ? ERRORS[error] : undefined }} />
      {googleEnabled && <GoogleButton />}
      <Field label="Email">
        <input name="email" defaultValue={state.fields?.email} type="email" required autoComplete="email" inputMode="email" className={inputClass} />
      </Field>
      <Field label="Password">
        <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
      <SubmitButton className="w-full">Log in</SubmitButton>
      <p className="text-center text-[14px] text-muted">
        New to Sinop?{" "}
        <Link href="/signup" className="font-semibold text-pandan-600 underline-offset-4 hover:underline">
          Create a free account
        </Link>
      </p>
    </form>
  );
}
