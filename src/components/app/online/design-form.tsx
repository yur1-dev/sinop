"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { saveShopDesign } from "@/server/actions/shop-design";
import { SHOP_COLORS } from "@/lib/shop-colors";
import { Field, FormMessage, inputClass, Panel, SubmitButton } from "@/components/app/ui/form";
import { ImageField } from "@/components/app/ui/image-field";

export function DesignForm({ logoUrl, coverUrl, color, tagline, canEdit }: { logoUrl: string; coverUrl: string; color: string; tagline: string; canEdit: boolean }) {
  const [state, action] = useActionState(saveShopDesign, {});
  const [picked, setPicked] = useState((SHOP_COLORS as readonly string[]).includes(color.toLowerCase()) ? color.toLowerCase() : SHOP_COLORS[0]);
  return (
    <Panel title="How your page looks" intro="Add your logo and a cover photo, pick your colour, and say what you're about.">
      <form action={action} className="space-y-5">
        <ImageField name="logo" label="Logo" shape="square" current={logoUrl} />
        <ImageField name="cover" label="Cover photo (wide)" shape="wide" current={coverUrl} />
        <fieldset>
          <legend className="text-[14px] font-medium">Colour</legend>
          <input type="hidden" name="color" value={picked} />
          <div className="mt-2 flex flex-wrap gap-2">
            {SHOP_COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={picked === c} onClick={() => setPicked(c)} className="inline-flex size-11 items-center justify-center rounded-full text-white ring-1 ring-line transition active:scale-90" style={{ background: c }}>
                {picked === c && <Check className="size-5" aria-hidden />}
              </button>
            ))}
          </div>
        </fieldset>
        <Field label="Tagline" hint="One line under your name.">
          <input name="tagline" defaultValue={tagline} maxLength={120} placeholder="Coffee brewed slow, in the heart of town" className={inputClass} />
        </Field>
        <FormMessage state={state} />
        {canEdit && <SubmitButton>Save design</SubmitButton>}
      </form>
    </Panel>
  );
}
