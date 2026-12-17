"use client";

import { useActionState, useState } from "react";
import { closeShiftFromOffice } from "@/server/actions/sales";
import { Button } from "@/components/app/ui/button";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { Sheet } from "@/components/app/ui/sheet";

export function CloseShiftFromOffice({ shiftId, who }: { shiftId: string; who: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(closeShiftFromOffice, {});
  return (
    <>
      <Button variant="ghost" size="md" className="mt-3 w-full" onClick={() => setOpen(true)}>
        Close this shift
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Close ${who}'s shift`} subtitle="For a shift someone forgot to close." width="max-w-md">
        <form action={action} className="space-y-4">
          <FormMessage state={state} />
          <Field label="Cash in the drawer now (₱)" hint="Count all the cash, including the starting cash.">
            <input name="countedCash" inputMode="decimal" data-kind="decimal" required placeholder="0.00" className={`${inputClass} tnum text-[22px]`} />
          </Field>
          <input type="hidden" name="shiftId" value={shiftId} />
          <SubmitButton className="w-full">Close shift</SubmitButton>
        </form>
      </Sheet>
    </>
  );
}
