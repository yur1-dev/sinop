"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LANG_COOKIE, translate, type Lang } from "@/lib/i18n";

export function saveLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}

/** Asked once, only for people in the Philippines. Either answer is remembered. */
export function LanguagePrompt() {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const answer = (lang: Lang) => {
    saveLang(lang);
    setOpen(false);
    router.refresh();
  };
  return (
    <div role="dialog" aria-label="Language" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-md rounded-2xl border border-line bg-paper p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] sm:bottom-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-pandan-50 text-pandan-700">
          <Languages className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">{translate("en", "lang.prompt.title")}</p>
          <p className="mt-0.5 text-[13px] text-muted">{translate("fil", "lang.prompt.body")}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => answer("fil")} className="min-h-11 rounded-full bg-pandan-600 px-4 text-[14px] font-semibold text-white transition hover:bg-pandan-700">
          Filipino
        </button>
        <button type="button" onClick={() => answer("en")} className="min-h-11 rounded-full border border-line px-4 text-[14px] font-semibold text-ink-2 transition hover:border-ink/25">
          English
        </button>
      </div>
    </div>
  );
}
