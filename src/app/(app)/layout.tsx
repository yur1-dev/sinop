import type { Metadata, Viewport } from "next";
import "@/styles/sinop.css";
import { fontVariables } from "@/lib/fonts";
import { FormEnhancer } from "@/components/app/ui/form-enhancer";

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

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" className={fontVariables}>
      <body className="min-h-dvh bg-mist font-sans text-ink antialiased">{children}
        <FormEnhancer /></body>
    </html>
  );
}
