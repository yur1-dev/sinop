"use client";

/* eslint-disable @next/next/no-img-element */
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { archiveItem, saveItem } from "@/server/actions/menu";
import type { MenuData, MenuItemData } from "@/server/menu";
import { compressImage } from "@/lib/compressImage";
import { peso } from "@/lib/money";
import { Sheet } from "@/components/app/ui/sheet";
import { Field, FormMessage, inputClass, Select, SubmitButton } from "@/components/app/ui/form";
import { Button } from "@/components/app/ui/button";

const SWATCHES = ["#E8F7F2", "#FDF1DC", "#FDE8E8", "#E7EEFC", "#EFEBFD", "#F5F7F6", "#FFF6CC", "#E6F4EA"];
const toPesoInput = (c: number) => (c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2));

export function ItemSheet({
  open,
  onClose,
  item,
  menu,
  defaultCategoryId,
}: {
  open: boolean;
  onClose: () => void;
  item: MenuItemData | null;
  menu: MenuData;
  defaultCategoryId: string | null;
}) {
  const [state, action] = useActionState(saveItem, {});
  const [preview, setPreview] = useState<string>(item?.imageUrl ?? "");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [swatch, setSwatch] = useState(item?.swatch ?? SWATCHES[0]);
  const [busy, setBusy] = useState(false);
  const [removing, startRemove] = useTransition();
  const [removeError, setRemoveError] = useState("");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state, onClose]);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    try {
      // Shrink on the phone first: faster upload on mobile data. The server re-encodes anyway.
      const small = await compressImage(f, 1200, 0.85);
      const dt = new DataTransfer();
      dt.items.add(small);
      if (fileRef.current) fileRef.current.files = dt.files;
      setPreview(URL.createObjectURL(small));
      setRemovePhoto(false);
    } catch {
      setPreview(URL.createObjectURL(f));
    } finally {
      setBusy(false);
    }
  }

  const f = state.fields;
  return (
    <Sheet open={open} onClose={onClose} title={item ? "Edit item" : "New item"} subtitle={item ? `${item.name} · ${peso(item.price)}` : undefined}>
      <form action={action} className="space-y-5">
        {item && <input type="hidden" name="id" value={item.id} />}
        <input type="hidden" name="swatch" value={swatch} />
        <input type="hidden" name="removePhoto" value={removePhoto ? "1" : "0"} />
        <FormMessage state={state} />

        <div className="flex items-center gap-4">
          <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl border border-line">
            {preview && !removePhoto ? (
              <img src={preview} alt="" className="size-full object-cover" />
            ) : (
              <div className="size-full" style={{ background: `radial-gradient(circle at 50% 60%, ${swatch} 0 36%, #f5f7f6 37%)` }} />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-paper px-4 text-[14px] font-semibold transition hover:bg-mist focus-within:outline-2 focus-within:outline-pandan-600">
              <ImagePlus className="size-4" aria-hidden />
              {busy ? "Preparing…" : preview && !removePhoto ? "Change photo" : "Add photo"}
              <input ref={fileRef} name="photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} className="sr-only" />
            </label>
            {preview && !removePhoto && (
              <Button variant="quiet" onClick={() => { setRemovePhoto(true); if (fileRef.current) fileRef.current.value = ""; }}>
                Remove
              </Button>
            )}
          </div>
        </div>
        {(!preview || removePhoto) && (
          <div>
            <p className="text-[14px] font-medium">Tile color</p>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Tile color">
              {SWATCHES.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={swatch === s}
                  aria-label={s}
                  onClick={() => setSwatch(s)}
                  className={`size-11 rounded-full border-2 transition ${swatch === s ? "border-ink" : "border-transparent"}`}
                  style={{ background: s }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_160px]">
          <Field label="Name">
            <input name="name" required maxLength={60} defaultValue={f?.name ?? item?.name ?? ""} className={inputClass} />
          </Field>
          <Field label="Price (₱)">
            <input
              name="price"
              required
              inputMode="decimal" data-kind="decimal"
              pattern="[0-9,]*(\.[0-9]{1,2})?"
              placeholder="120"
              defaultValue={f?.price ?? (item ? toPesoInput(item.price) : "")}
              className={`${inputClass} tnum`}
            />
          </Field>
        </div>

        <Field label="Category">
          <Select name="categoryId" key={f?.categoryId} defaultValue={f?.categoryId ?? item?.categoryId ?? defaultCategoryId ?? ""}>
            <option value="">No category</option>
            {menu.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Description" hint="Optional. Shows on your online menu.">
          <textarea name="description" maxLength={200} rows={2} defaultValue={f?.description ?? item?.description ?? ""} className={`${inputClass} h-auto py-3`} />
        </Field>

        <fieldset>
          <legend className="text-[14px] font-medium">Add-ons</legend>
          {menu.groups.length === 0 ? (
            <p className="mt-1 text-[13px] text-muted">No add-on groups yet. Create Size, Milk or Sugar level under Add-ons.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {menu.groups.map((g) => (
                <label key={g.id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line px-4 text-[14px] font-medium has-[:checked]:border-pandan-600 has-[:checked]:bg-pandan-50 has-[:checked]:text-pandan-700">
                  <input type="checkbox" name="optionGroupIds" value={g.id} defaultChecked={item?.optionGroupIds.includes(g.id)} className="size-4 accent-[#0F7A65]" />
                  {g.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-wrap items-center gap-3 border-t border-line bg-paper px-5 py-4 sm:-mx-6 sm:px-6">
          {item && (
            <Button
              variant="quiet"
              disabled={removing}
              onClick={() =>
                startRemove(async () => {
                  // Two taps instead of a browser confirm(): works the same on every tablet.
                  if (!confirmRemove) return setConfirmRemove(true);
                  const r = await archiveItem(item.id);
                  if (r.error) setRemoveError(r.error);
                  else onClose();
                })
              }
              className="text-danger"
            >
              <Trash2 className="size-4" aria-hidden /> {confirmRemove ? "Tap again to remove" : "Remove"}
            </Button>
          )}
          {removeError && <p className="text-[13px] text-danger">{removeError}</p>}
          <SubmitButton size="lg" className="ml-auto min-w-36">
            {item ? "Save" : "Add item"}
          </SubmitButton>
        </div>
      </form>
    </Sheet>
  );
}
