"use client";

import { createContext, useContext } from "react";
import { translate, type Key, type Lang } from "@/lib/i18n";

const Ctx = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export function useLang(): Lang {
  return useContext(Ctx);
}

/** Client-side translate: const t = useT(); t("nav.home") */
export function useT() {
  const lang = useContext(Ctx);
  return (key: Key, vars?: Record<string, string>) => translate(lang, key, vars);
}
