"use client";

/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { compressImage } from "@/lib/compressImage";

/**
 * Pick one picture, see it at the exact shape it will be shown, send it with the surrounding form.
 * Big photos are shrunk on the phone first; small PNGs are left alone so logos keep their transparency.
 */
export function ImageField({ name, current, label, shape }: { name: string; current?: string; label: string; shape: "circle" | "square" | "wide" }) {
  const [preview, setPreview] = useState(current ?? "");
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = shape === "wide" ? "aspect-[5/2] w-full rounded-2xl" : shape === "circle" ? "size-24 rounded-full" : "size-24 rounded-2xl";

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    let file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 900_000) {
        file = await compressImage(file, 1600, 0.85);
        const dt = new DataTransfer();
        dt.items.add(file);
        if (input.current) input.current.files = dt.files;
      }
    } catch {
      // Keep the original; the server checks it anyway.
    }
    setPreview(URL.createObjectURL(file));
    setRemoved(false);
    setBusy(false);
  }

  const show = preview && !removed;
  return (
    <div>
      <p className="text-[14px] font-medium">{label}</p>
      <input type="hidden" name={`${name}Remove`} value={removed ? "1" : ""} />
      <div className={`mt-2 flex gap-4 ${shape === "wide" ? "flex-col" : "items-center"}`}>
        <div className={`relative shrink-0 overflow-hidden border border-dashed border-line bg-mist ${box}`}>
          {show ? <img src={preview} alt="" referrerPolicy="no-referrer" className={`size-full ${shape === "square" ? "object-contain" : "object-cover"}`} /> : <ImagePlus className="absolute inset-0 m-auto size-6 text-subtle" aria-hidden />}
        </div>
        <div className="flex gap-2">
          <label className="inline-flex h-11 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-[14px] font-semibold focus-within:outline-2 focus-within:outline-pandan-600">
            {busy ? "Preparing…" : show ? "Change" : "Upload"}
            <input ref={input} name={name} type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" />
          </label>
          {show && (
            <button type="button" className="h-11 rounded-full px-3 text-[14px] font-semibold text-muted" onClick={() => { setRemoved(true); if (input.current) input.current.value = ""; }}>
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
