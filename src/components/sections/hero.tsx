import { Check } from "lucide-react";
import { Accent, ButtonLink, Container, Label } from "@/components/ui/primitives";
import { ProductMock } from "./product-mock";

export function Hero() {
  return (
    <section className="bg-umaga relative -mt-16 overflow-hidden pt-16 md:-mt-[72px] md:pt-[72px]">
      <div aria-hidden className="hairline-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(#000,transparent_85%)]" />
      <div aria-hidden className="pointer-events-none absolute -right-40 top-10 size-[520px] rounded-full bg-mint/25 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -left-40 bottom-0 size-[420px] rounded-full bg-calamansi/30 blur-[120px]" />

      <Container className="relative grid grid-cols-1 items-center gap-14 pb-24 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-32">
        <div className="min-w-0">
          <Label>POS · Inventory · Online presence</Label>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,5.2vw+1rem,5.25rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-balance">
            Masinop na negosyo,{" "}
            <span className="inline-flex translate-y-[-0.08em] items-center rounded-full bg-ink px-[0.22em] py-[0.12em] align-middle">
              <span className="live-dot !size-[0.22em]" />
            </span>{" "}
            <Accent>simula ngayon.</Accent>
          </h1>
          <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-ink-2">
            Sinop runs your counter, tracks your stock, and gets you found on Google, all{" "}
            <b className="font-semibold text-ink">set up for you, in person, in one day.</b> Built for Filipino small businesses, from cafés to retail stores.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="#demo" variant="primary">
              Book a free setup visit
            </ButtonLink>
            <ButtonLink href="#pricing" variant="ghost">
              See pricing, free to start
            </ButtonLink>
          </div>
          <ul className="mt-8 grid grid-cols-1 gap-2 text-[14px] text-ink-2 sm:grid-cols-2">
            {["Works offline", "GCash & Maya QR", "Recipe-based inventory", "Owner app on your phone"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-pandan-50 text-pandan-600">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="min-w-0 pb-10 lg:pb-0">
          <ProductMock />
        </div>
      </Container>
    </section>
  );
}
