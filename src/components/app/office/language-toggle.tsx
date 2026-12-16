"use client";

import { useRouter } from "next/navigation";
import { LANGS, type Lang } from "@/lib/i18n";
import { useLang } from "@/components/app/lang-provider";
import { saveLang } from "@/components/app/lang-prompt";

export function LanguageToggle() {
  const router = useRouter();
  const lang = useLang();
  function pick(l: Lang) {
    saveLang(l);
    router.refresh();
  }
  return (
    <div role="radiogroup" aria-label="Language" className="grid grid-cols-2 gap-2 sm:max-w-md">
      {LANGS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={lang === id}
          onClick={() => pick(id)}
          className={`min-h-12 rounded-2xl border text-[14px] font-semibold transition ${
            lang === id ? "border-ink bg-ink text-on-ink" : "border-line bg-paper text-ink-2 hover:border-ink/25"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
