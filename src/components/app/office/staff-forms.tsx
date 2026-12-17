"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { createStaff, resetStaffPin, setStaffActive, updateStaff } from "@/server/actions/staff";
import { Field, FormMessage, inputClass, Select, SubmitButton } from "@/components/app/ui/form";
import { Button } from "@/components/app/ui/button";
import { Sheet } from "@/components/app/ui/sheet";

const pinProps = {
  type: "password",
  inputMode: "numeric" as const,
  "data-kind": "pin",
  pattern: "\\d{4,6}",
  minLength: 4,
  maxLength: 6,
  autoComplete: "off",
  required: true,
};

export function AddStaffForm() {
  const [state, action] = useActionState(createStaff, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <FormMessage state={state} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input name="name" defaultValue={state.fields?.name} required maxLength={40} className={inputClass} />
        </Field>
        <Field label="Job title" hint="Optional, like Barista or Kitchen.">
          <input name="title" maxLength={40} className={inputClass} />
        </Field>
        <Field label="Access">
          <Select name="role" key={state.fields?.role} defaultValue={state.fields?.role || "cashier"}>
            <option value="cashier">Cashier</option>
            <option value="manager">Manager</option>
          </Select>
        </Field>
        <Field label="PIN" hint="4 to 6 digits. Not 1234 or 0000.">
          <input name="pin" {...pinProps} className={inputClass} />
        </Field>
      </div>
      <SubmitButton size="md">Add staff</SubmitButton>
    </form>
  );
}

export function EditStaffForm({ staffId, name, title, role }: { staffId: string; name: string; title: string; role: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(updateStaff, {});
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);
  return (
    <>
      <Button variant="ghost" size="md" onClick={() => setOpen(true)}>
        Edit
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Edit ${name}`} width="max-w-md">
        <form action={action} className="space-y-4">
          <input type="hidden" name="staffId" value={staffId} />
          <FormMessage state={state.error ? state : {}} />
          <Field label="Name">
            <input name="name" defaultValue={name} required maxLength={40} className={inputClass} />
          </Field>
          <Field label="Job title" hint="Shown on the team page.">
            <input name="title" defaultValue={title} maxLength={40} className={inputClass} />
          </Field>
          <Field label="Access">
            <Select name="role" defaultValue={role}>
              <option value="cashier">Cashier</option>
              <option value="manager">Manager</option>
            </Select>
          </Field>
          <SubmitButton className="w-full">Save</SubmitButton>
        </form>
      </Sheet>
    </>
  );
}

export function ResetPinForm({ staffId, name }: { staffId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(resetStaffPin, {});
  useEffect(() => {
    if (state.ok) setOpen(false);
  }, [state]);
  if (!open)
    return (
      <Button variant="ghost" size="md" onClick={() => setOpen(true)}>
        Change PIN
      </Button>
    );
  return (
    <form action={action} className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
      <input type="hidden" name="staffId" value={staffId} />
      <label className="sr-only" htmlFor={`pin-${staffId}`}>
        New PIN for {name}
      </label>
      <input id={`pin-${staffId}`} name="pin" placeholder="New PIN" {...pinProps} className={`${inputClass} mt-0 h-11 w-32`} />
      <SubmitButton size="md">Save</SubmitButton>
      <Button variant="quiet" size="md" onClick={() => setOpen(false)}>
        Cancel
      </Button>
      {state.error && <p className="w-full text-[13px] font-medium text-danger">{state.error}</p>}
    </form>
  );
}

export function ToggleStaff({ staffId, active }: { staffId: string; active: boolean }) {
  return (
    <form action={setStaffActive}>
      <input type="hidden" name="staffId" value={staffId} />
      <input type="hidden" name="active" value={active ? "false" : "true"} />
      <SubmitButton size="md" variant={active ? "quiet" : "ghost"}>
        {active ? "Turn off" : "Turn on"}
      </SubmitButton>
    </form>
  );
}
