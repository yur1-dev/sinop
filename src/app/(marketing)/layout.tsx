import type { Metadata, Viewport } from "next";
import "@/styles/sinop.css";
import { siteConfig } from "@/lib/site-config";
import { fontVariables } from "@/lib/fonts";
import { FormEnhancer } from "@/components/app/ui/form-enhancer";

export const viewport: Viewport = {
  themeColor: "#0c1116",
  width: "device-width",
  initialScale: 1,
};

const title = `${siteConfig.name} — POS, inventory & online presence for PH small businesses`;

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: title, template: `%s — ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [
    "POS Philippines",
    "small business POS Philippines",
    "café POS",
    "restaurant POS Philippines",
    "inventory system Philippines",
    "GCash POS",
    "POS Tarlac",
    "POS Nueva Ecija",
    "POS Cabanatuan",
    "Google Business Profile Philippines",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: siteConfig.name,
    title,
    description: siteConfig.description,
    locale: siteConfig.locale,
  },
  twitter: { card: "summary_large_image", title, description: siteConfig.description },
  robots: { index: true, follow: true },
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-PH"
      className={fontVariables}
      data-theme="dark"
      suppressHydrationWarning
    >
      <head>
        {/* Enables scroll-reveal styles only when JS runs, so content is never hidden without it. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-dvh bg-mist font-sans text-ink">
        {children}
        <FormEnhancer />
      </body>
    </html>
  );
}
