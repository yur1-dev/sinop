// English is the base language. Filipino is offered to people in the Philippines and can be chosen in Settings.
// To translate more of the app: add a key here, then use t("key") where the English text is.

export type Lang = "en" | "fil";
export const LANG_COOKIE = "sinop_lang";
export const LANGS: { id: Lang; label: string }[] = [
  { id: "en", label: "English" },
  { id: "fil", label: "Filipino" },
];

const en = {
  "nav.home": "Home",
  "nav.menu": "Menu",
  "nav.online": "Online",
  "nav.reports": "Reports",
  "nav.stock": "Inventory",
  "nav.settings": "Settings",
  "nav.register": "Register",
  "home.greeting": "Good day, {name}.",
  "home.welcome": "Welcome to Sinop, {name}.",
  "cart.empty.title": "No order yet.",
  "cart.empty.body": "Tap an item to start. Let's make the first sale!",
  "register.noMenu": "No menu yet. Add items in the back office (Menu).",
  "settings.appearance": "Appearance",
  "settings.appearance.intro": "Dark is easier on the eyes at night. Auto follows your phone.",
  "settings.language": "Language",
  "settings.language.intro": "Only some screens are translated so far. The rest stay in English.",
  "theme.auto": "Auto",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "lang.prompt.title": "Want Sinop in Filipino?",
  "lang.prompt.body": "Gusto mo bang gamitin ang Sinop sa Filipino? You can change this anytime in Settings.",
  "lang.prompt.yes": "Yes, Filipino",
  "lang.prompt.no": "Keep English",
} as const;

export type Key = keyof typeof en;

const fil: Record<Key, string> = {
  "nav.home": "Home",
  "nav.menu": "Menu",
  "nav.online": "Online",
  "nav.reports": "Ulat",
  "nav.stock": "Imbentaryo",
  "nav.settings": "Mga Setting",
  "nav.register": "Kaha",
  "home.greeting": "Magandang araw, {name}.",
  "home.welcome": "Maligayang pagdating sa Sinop, {name}.",
  "cart.empty.title": "Wala pang order.",
  "cart.empty.body": "Pumili ng item para magsimula. Unang benta, tara!",
  "register.noMenu": "Wala pang menu. Magdagdag ng items sa back office (Menu).",
  "settings.appearance": "Itsura",
  "settings.appearance.intro": "Mas madali sa mata ang madilim kapag gabi. Sinusunod ng Auto ang phone mo.",
  "settings.language": "Wika",
  "settings.language.intro": "Ilang screen pa lang ang naisasalin. Nasa English pa ang iba.",
  "theme.auto": "Auto",
  "theme.light": "Maliwanag",
  "theme.dark": "Madilim",
  "lang.prompt.title": "Gusto mo ba ang Sinop sa Filipino?",
  "lang.prompt.body": "Want Sinop in Filipino? You can change this anytime in Settings.",
  "lang.prompt.yes": "Oo, Filipino",
  "lang.prompt.no": "English na lang",
};

const DICT: Record<Lang, Record<Key, string>> = { en, fil };

export function translate(lang: Lang, key: Key, vars?: Record<string, string>): string {
  let s: string = DICT[lang][key] ?? en[key];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

export function parseLang(v: string | undefined | null): Lang | null {
  return v === "en" || v === "fil" ? v : null;
}

/** Offer Filipino when the visitor is in the Philippines or their phone is set to Filipino. Never switches by itself. */
export function suggestsFilipino(country: string | null, acceptLanguage: string | null): boolean {
  if (country?.toUpperCase() === "PH") return true;
  return /(^|,)\s*(fil|tl)\b/i.test(acceptLanguage ?? "");
}
