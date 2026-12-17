import { MapPin, MessageCircle, Phone } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { Accent, Container, SectionHeading } from "@/components/ui/primitives";
import { DemoForm } from "./demo-form";

export function Demo() {
  return (
    <section id="demo" className="bg-umaga relative overflow-hidden border-t border-line py-24 md:py-32">
      <div aria-hidden className="pointer-events-none absolute -right-32 top-20 size-[420px] rounded-full bg-mint/25 blur-[120px]" />
      <Container className="relative grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading
            label="08 · Book a visit"
            title={
              <>
                Let's talk over coffee. <Accent>The setup visit is free.</Accent>
              </>
            }
            intro="Tell us about your shop. We'll visit, look at how you sell today, check your Google listing, and show you Sinop on a real tablet. No pressure to sign up."
          />
          <ul className="mt-10 space-y-4 text-[15px]">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-5 shrink-0 text-pandan-600" />
              <span>
                <b className="font-semibold">In-person visits:</b> <span className="text-muted">{siteConfig.contact.area}</span>
              </span>
            </li>
            <li className="flex items-start gap-3">
              <MessageCircle className="mt-0.5 size-5 shrink-0 text-pandan-600" />
              <a href={siteConfig.contact.messenger} className="hover:text-pandan-600" target="_blank" rel="noreferrer">
                <b className="font-semibold">Messenger:</b> <span className="text-muted">fastest way to reach us</span>
              </a>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 size-5 shrink-0 text-pandan-600" />
              <a href={`tel:${siteConfig.contact.phone.replace(/\s/g, "")}`} className="hover:text-pandan-600">
                <b className="font-semibold">Call or text:</b> <span className="text-muted">{siteConfig.contact.phone}</span>
              </a>
            </li>
          </ul>
        </div>
        <DemoForm />
      </Container>
    </section>
  );
}
