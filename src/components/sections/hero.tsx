import { ArrowDown } from "lucide-react";
import { Accent, ButtonLink, Callout, Container, Label } from "@/components/ui/primitives";
import { ProductMock } from "./product-mock";

const notes = [
  "Tap, customize, charge in 3 taps",
  "Receipts and kitchen tickets print on any thermal printer",
  "You see every sale live on your phone",
];

const specs = ["Works offline", "GCash & Maya QR", "Recipe-based inventory", "Owner app on your phone", "Prints on any thermal printer", "Free to start", "7-day free Growth trial", "Set up in person, in one day"];

export function Hero() {
  return (
    <section className="relative -mt-16 overflow-hidden bg-mist pt-16 md:-mt-[72px] md:pt-[72px]">
      <div aria-hidden className="dot-grid pointer-events-none absolute inset-0 opacity-70 [mask-image:linear-gradient(#000_30%,transparent_95%)]" />
      <div aria-hidden className="pointer-events-none absolute -right-40 top-0 size-[520px] rounded-full bg-mint/20 blur-[130px]" />

      <Container className="relative pb-16 pt-12 md:pt-16 lg:pb-24">
        <div className="flex items-center justify-between gap-4">
          <Label>POS · Inventory · Online presence</Label>
          <span className="label hidden sm:inline">Tarlac · Nueva Ecija · PH</span>
        </div>

        <h1 className="mt-6 max-w-[15ch] font-display text-[clamp(2.9rem,7.2vw,6.6rem)] font-semibold leading-[0.94] tracking-[-0.045em] text-balance sm:max-w-[16ch]">
          A tidier business, <Accent>starting today.</Accent>
        </h1>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-8">
          <div className="min-w-0">
            <p className="max-w-md text-[18px] leading-relaxed text-ink-2">
              Sinop runs your counter, tracks your stock, and gets you found on Google. We{" "}
              <b className="font-semibold text-ink">set it up for you, in person, in one day.</b>
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="#demo" variant="primary">
                Book a free setup visit
              </ButtonLink>
              <ButtonLink href="#pricing" variant="ghost">
                See pricing
              </ButtonLink>
            </div>
            <a href="/download" className="mt-5 inline-flex min-h-11 items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted transition hover:text-ink">
              Android app (APK) <span aria-hidden>→</span>
            </a>
            <ol className="mt-10 space-y-3 border-t border-ink/15 pt-5 lg:hidden">
              {notes.map((n, i) => (
                <li key={n} className="flex gap-3 text-[14px] text-ink-2">
                  <span className="label !text-ink">0{i + 1}</span>
                  {n}
                </li>
              ))}
            </ol>
            <a href="#features" className="mt-12 hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted transition hover:text-ink lg:inline-flex">
              <ArrowDown className="size-3.5" /> What it does
            </a>
          </div>

          <div className="relative min-w-0 pb-12 lg:pb-8 lg:pl-6 lg:pt-10">
            <ProductMock />
            <Callout dir="d" len={40} className="absolute -top-6 left-[24%] hidden lg:flex">
              {notes[0]}
            </Callout>
            <Callout dir="l" len={64} className="absolute right-[2%] top-[46%] hidden xl:flex">
              {notes[1]}
            </Callout>
            <Callout dir="r" len={56} className="absolute -bottom-4 right-[158px] hidden lg:flex">
              {notes[2]}
            </Callout>
          </div>
        </div>
      </Container>

      {/* spec strip */}
      <div className="relative overflow-hidden border-y border-ink/15 bg-mist py-3.5" aria-label="At a glance">
        <div className="marquee flex w-max items-center gap-8 whitespace-nowrap font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-ink-2">
          {[...specs, ...specs].map((s, i) => (
            <span key={i} className="flex items-center gap-8" aria-hidden={i >= specs.length}>
              {s}
              <span className="size-1.5 bg-ink" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
