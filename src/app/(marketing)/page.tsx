import { SiteNavbar } from "@/components/layout/site-navbar";
import { SiteFooter } from "@/components/layout/site-footer";
import { AppBand } from "@/components/sections/app-band";
import { Hero } from "@/components/sections/hero";
import { Features } from "@/components/sections/features";
import { HowItWorks } from "@/components/sections/how-it-works";
import { WhoFor } from "@/components/sections/who-for";
import { Pricing } from "@/components/sections/pricing";
import { Bundle } from "@/components/sections/bundle";
import { Testimonials } from "@/components/sections/testimonials";
import { Faq } from "@/components/sections/faq";
import { Demo } from "@/components/sections/demo";
import { plans, siteConfig } from "@/lib/site-config";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: siteConfig.name,
        url: siteConfig.url,
        logo: `${siteConfig.url}/brand/icon-light.svg`,
        email: siteConfig.contact.email,
        areaServed: "PH",
      },
      {
        "@type": "SoftwareApplication",
        name: `${siteConfig.name} POS`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, Android, iOS",
        description: siteConfig.description,
        offers: plans.map((p) => ({
          "@type": "Offer",
          name: p.name,
          price: p.monthly,
          priceCurrency: "PHP",
        })),
      },
    ],
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-on-ink"
      >
        Skip to content
      </a>
      <SiteNavbar />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <WhoFor />
        <Pricing />
        <Bundle />
        <Testimonials />
        <AppBand />
        <Faq />
        <Demo />
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
