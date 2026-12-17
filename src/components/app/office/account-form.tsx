"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Briefcase, Camera, ChevronRight, KeyRound, Mail, Pencil, UserRound } from "lucide-react";
import { updateMyProfile } from "@/server/actions/account";
import { compressImage } from "@/lib/compressImage";
import { OwnerPinForm } from "@/components/app/auth/owner-pin-forms";
import { Avatar } from "@/components/app/ui/avatar";
import { Field, FormMessage, inputClass, SubmitButton } from "@/components/app/ui/form";
import { Sheet } from "@/components/app/ui/sheet";

type Editing = "name" | "title" | "pin" | null;

/** Profile the way social apps do it: tap the photo to change it, tap a line to edit just that line. */
export function AccountForm({ name, title, email, avatarUrl, isOwner }: { name: string; title: string; email: string; avatarUrl: string; isOwner: boolean }) {
  const [state, action, saving] = useActionState(updateMyProfile, {});
  const [editing, setEditing] = useState<Editing>(null);
  const [preview, setPreview] = useState("");
  const photoForm = useRef<HTMLFormElement>(null);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) setEditing(null);
    setPreview("");
  }, [state]);

  async function pick() {
    let picked = file.current?.files?.[0];
    if (!picked) return;
    try {
      if (picked.size > 900_000) {
        picked = await compressImage(picked, 1600, 0.85);
        const dt = new DataTransfer();
        dt.items.add(picked);
        file.current!.files = dt.files;
      }
    } catch {
      // Keep the original; the server checks it anyway.
    }
    setPreview(URL.createObjectURL(picked));
    photoForm.current?.requestSubmit();
  }

  const rows = [
    { key: "name" as const, Icon: UserRound, label: "Name", value: name },
    { key: "title" as const, Icon: Briefcase, label: "Job title", value: title || "Owner" },
    { key: null, Icon: Mail, label: "Email", value: email },
    ...(isOwner ? [{ key: "pin" as const, Icon: KeyRound, label: "Owner PIN", value: "Change your 4-digit PIN" }] : []),
  ];

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-[28px] border border-line bg-paper text-center">
        <div className="hero-card h-28" aria-hidden />
        <form ref={photoForm} action={action} className="-mt-16 flex flex-col items-center px-4 pb-5">
          <input type="hidden" name="name" value={name} />
          <input type="hidden" name="title" value={title} />
          <label className="relative cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-pandan-600">
            <Avatar name={name} url={preview || avatarUrl} className={`size-32 border-4 border-paper text-[48px] ${saving ? "animate-pulse" : ""}`} />
            <span className="absolute bottom-1 right-1 flex size-10 items-center justify-center rounded-full border-2 border-paper bg-pandan-600 text-white">
              <Camera className="size-5" aria-hidden />
            </span>
            <span className="sr-only">Change your photo</span>
            <input ref={file} name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" />
          </label>
          <h1 className="mt-3 max-w-full truncate font-display text-[26px] font-semibold tracking-[-0.03em]">{name}</h1>
          <p className="text-[14px] text-muted">{title || "Owner"}</p>
          {avatarUrl && (
            <button type="submit" name="photoRemove" value="1" className="mt-1 min-h-11 px-4 text-[13px] font-semibold text-muted underline">
              Remove photo
            </button>
          )}
          {!editing && (saving || state.ok || state.error) && (
            <p role="status" className={`mt-1 text-[14px] font-semibold ${state.error ? "text-danger" : "text-pandan-500"}`}>
              {saving ? "Saving…" : (state.error ?? "Saved")}
            </p>
          )}
        </form>
      </section>

      <ul className="divide-y divide-line overflow-hidden rounded-[28px] border border-line bg-paper">
        {rows.map(({ key, Icon, label, value }) => {
          const inner = (
            <>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mist">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-[12px] text-muted">{label}</span>
                <span className="block truncate text-[15px] font-semibold">{value}</span>
              </span>
              {key === "pin" ? <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden /> : key && <Pencil className="size-4 shrink-0 text-subtle" aria-hidden />}
            </>
          );
          return (
            <li key={label}>
              {key ? (
                <button type="button" onClick={() => setEditing(key)} className="flex min-h-[68px] w-full items-center gap-3 px-4 transition active:bg-mist">
                  {inner}
                </button>
              ) : (
                <div className="flex min-h-[68px] items-center gap-3 px-4">{inner}</div>
              )}
            </li>
          );
        })}
      </ul>

      <Sheet open={editing === "name" || editing === "title"} onClose={() => setEditing(null)} title={editing === "title" ? "Job title" : "Your name"} width="max-w-md">
        <form action={action} className="space-y-4">
          <FormMessage state={state.error ? state : {}} />
          {editing === "title" ? (
            <>
              <input type="hidden" name="name" value={name} />
              <Field label="Job title" hint="For example: Founder, Head barista. Leave empty to show Owner.">
                <input name="title" defaultValue={title} maxLength={40} autoFocus className={inputClass} />
              </Field>
            </>
          ) : (
            <>
              <input type="hidden" name="title" value={title} />
              <Field label="Your name" hint="Shown on the register and receipts.">
                <input name="name" defaultValue={name} required minLength={2} maxLength={80} autoComplete="name" autoFocus className={inputClass} />
              </Field>
            </>
          )}
          <SubmitButton className="w-full">Save</SubmitButton>
        </form>
      </Sheet>
      <Sheet open={editing === "pin"} onClose={() => setEditing(null)} title="Owner PIN" subtitle="Asked on any device that is also a register." width="max-w-md">
        <OwnerPinForm />
      </Sheet>
    </div>
  );
}
