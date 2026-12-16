import { cookies, headers } from "next/headers";
import { LANG_COOKIE, parseLang, suggestsFilipino, translate, type Key, type Lang } from "@/lib/i18n";

/** The language this request should use. English unless the person chose Filipino. */
export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value) ?? "en";
}

/** True only if they have not chosen yet AND their location or phone language suggests Filipino. */
export async function shouldAskLanguage(): Promise<boolean> {
  if (parseLang((await cookies()).get(LANG_COOKIE)?.value)) return false;
  const h = await headers();
  return suggestsFilipino(h.get("x-vercel-ip-country"), h.get("accept-language"));
}

export async function getT() {
  const lang = await getLang();
  return (key: Key, vars?: Record<string, string>) => translate(lang, key, vars);
}
