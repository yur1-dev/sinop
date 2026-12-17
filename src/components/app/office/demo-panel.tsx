"use client";

import { useActionState } from "react";
import { demoData } from "@/server/actions/demo";
import { FormMessage, SubmitButton } from "@/components/app/ui/form";

export function DemoPanel({ loaded }: { loaded: boolean }) {
  const [state, action] = useActionState(demoData, {});
  return (
    <form action={action} className="space-y-3">
      <FormMessage state={state} />
      <input type="hidden" name="do" value={loaded ? "remove" : "add"} />
      <SubmitButton size="lg" variant={loaded ? "ghost" : "primary"} className="w-full sm:w-auto">
        {loaded ? "Remove demo data" : "Add demo data"}
      </SubmitButton>
    </form>
  );
}
