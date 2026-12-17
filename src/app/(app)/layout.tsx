import type { Metadata, Viewport } from "next";
import "@/styles/sinop.css";
import { fontVariables } from "@/lib/fonts";
import { FormEnhancer } from "@/components/app/ui/form-enhancer";
import { LangProvider } from "@/components/app/lang-provider";
import { TopProgress } from "@/components/app/top-progress";
import { NativeBars } from "@/components/app/native-bars";
import { LanguagePrompt } from "@/components/app/lang-prompt";
import { getLang, shouldAskLanguage } from "@/server/lang";

// Root layout for the Sinop app (register, back office, owner view, design system).
// Separate from (marketing) and (legacy) so each has its own <html>/<body>.

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: { default: "Sinop", template: "%s · Sinop" },
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Sinop", statusBarStyle: "black-translucent" },
};

// Runs before first paint so a dark phone never flashes white.
const THEME_SCRIPT = `try{var t=localStorage.getItem("sinop-theme");document.documentElement.dataset.theme=t==="dark"||t==="light"?t:"auto"}catch(e){}`;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const ask = await shouldAskLanguage();
  return (
    <html lang={lang === "fil" ? "fil-PH" : "en-PH"} className={fontVariables} data-theme="auto" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh bg-mist font-sans text-ink antialiased"><LangProvider lang={lang}>{children}</LangProvider>
        {ask && <LanguagePrompt />}
        <TopProgress />
        <FormEnhancer />
        <NativeBars /></body>
    </html>
  );
}
