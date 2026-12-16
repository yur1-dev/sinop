import { Check, Sparkles } from "lucide-react";
import { Accent, ButtonLink, Container, Label, peso } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";
import { presence } from "@/lib/site-config";

export function Bundle() {
  return (
    <section id="bundle" className="border-t border-line py-24 md:py-32">
      <Container>
        <Label>05 · Your website</Label>
        <h2 className="mt-4 max-w-3xl font-display text-[clamp(2rem,3.2vw+1rem,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
          Rent it monthly, or <Accent>buy it once.</Accent>
        </h2>
        <p className="mt-5 max-w-2xl text-[17px] leading-relaxed text-muted">
          Sinop Presence is your shop’s website and Google listing. It is separate from the register above, so you can take
          either one or both.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Option
            tag="Option A · We run it"
            price={peso(presence.monthly)}
            unit="/month"
            note={`Plus ${peso(presence.buildFee)} build fee, once. ${presence.minMonths}-month minimum.`}
            items={presence.monthlyFeatures}
            cta="Start monthly"
          />
          <Option
            tag="Option B · You own it"
            price={peso(presence.buyout)}
            unit=" once"
            note={`Half to start (non-refundable), half at handover. Care plan after, if you want it: ${peso(presence.care)}/month.`}
            items={presence.buyoutFeatures}
            cta="Buy my website"
          />
        </div>

        <p className="mt-4 text-[14px] leading-relaxed text-muted">
          Monthly plans are paid in advance and include two small changes a month. Leaving before the minimum means paying the months left. If you stop the monthly plan, the website goes offline and the domain stays in your name. Buying covers your website
          only: the Sinop register stays a subscription. Prices are VAT-exclusive.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Reveal className="flex h-full flex-col justify-between rounded-2xl border border-line bg-paper p-6 md:p-7">
            <div>
              <p className="label">[ Bundle · register + website ]</p>
              <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
                <span className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">{peso(presence.bundle)}</span>
                <span className="text-muted">/month</span>
                <span className="tnum text-subtle line-through">{peso(presence.monthly + 799)}</span>
              </p>
              <p className="mt-3 text-[15px] text-muted">Growth register plan and the monthly website, together. Same build fee and 6-month minimum.</p>
            </div>
            <ButtonLink href="#demo" variant="light" className="mt-6 w-full sm:w-auto sm:self-start">
              Get the bundle
            </ButtonLink>
          </Reveal>

          <Reveal delay={120} className="rounded-2xl border border-pandan-600/50 bg-night-3 p-6 text-white md:p-7">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-calamansi" />
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-calamansi">Founding {presence.founding.slots} · limited slots</span>
            </div>
            <p className="mt-4 flex flex-wrap items-baseline gap-x-3">
              <span className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">{peso(presence.founding.price)}</span>
              <span className="text-white/60">/month for the bundle, locked 24 months</span>
            </p>
            <p className="mt-3 text-[15px] text-white/70">
              For our first {presence.founding.slots} shops: setup, menu encoding and website build fee free, with a{" "}
              {presence.founding.months}-month agreement. In exchange, we ask for honest feedback and a short testimonial.
            </p>
            <ButtonLink href="#demo" variant="light" className="mt-6 w-full sm:w-auto">
              Claim a founding slot
            </ButtonLink>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function Option({ tag, price, unit, note, items, cta }: { tag: string; price: string; unit: string; note: string; items: readonly string[]; cta: string }) {
  return (
    <Reveal className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6 md:p-7">
      <p className="label">[ {tag} ]</p>
      <p className="mt-4 flex items-baseline gap-1.5">
        <span className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">{price}</span>
        <span className="text-muted">{unit}</span>
      </p>
      <p className="mt-2 text-[13px] text-pandan-600">{note}</p>
      <ul className="mb-6 mt-5 space-y-2.5 text-[14px] text-ink-2">
        {items.map((i) => (
          <li key={i} className="flex gap-2.5">
            <Check className="mt-0.5 size-4 shrink-0 text-pandan-600" strokeWidth={2.5} />
            {i}
          </li>
        ))}
      </ul>
      <ButtonLink href="#demo" variant="ink" className="mt-auto w-full">
        {cta}
      </ButtonLink>
    </Reveal>
  );
}
