import type { Metadata, Viewport } from "next";
import "@/styles/sinop.css";
import { fontVariables } from "@/lib/fonts";
import { FormEnhancer } from "@/components/app/ui/form-enhancer";

// Public pages for a shop's customers (menu, ordering, order tracking). No login. Own <html>, like the other groups.
export const viewport: Viewport = { themeColor: "#0b0f13", width: "device-width", initialScale: 1, viewportFit: "cover" };
export const metadata: Metadata = { title: "Menu", referrer: "no-referrer" };

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-PH" className={fontVariables} data-theme="dark">
      <body className="min-h-dvh bg-mist font-sans text-ink antialiased">{children}
        <FormEnhancer /></body>
    </html>
  );
}
