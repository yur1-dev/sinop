import { Check, Sparkles } from "lucide-react";
import { Accent, ButtonLink, Container, Label, peso } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

const pos = ["Growth plan POS", "Inventory & recipe costing", "Owner mobile view", "Online ordering link + table QR"];
const presence = [
  "Website with your menu, synced from the POS",
  "Your own domain (.com or .ph)",
  "Google Business Profile setup & optimization",
  "Monthly Google posts & review requests",
];

export function Bundle() {
  return (
    <section id="bundle" className="border-t border-line py-24 md:py-32">
      <Container>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <Label>05 · The Sinop bundle</Label>
            <h2 className="mt-4 font-display text-[clamp(2rem,3.2vw+1rem,3.5rem)] font-semibold leading-[1.02] tracking-[-0.035em] text-balance">
              A POS that also <Accent>brings in customers.</Accent>
            </h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
              Other POS brands stop at the counter. We also build your website and fix your Google listing, so people searching “near me” actually find you and order.
            </p>

            <Reveal className="mt-8 rounded-2xl border border-pandan-600/50 bg-night-3 p-6 text-white md:p-7">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-calamansi" />
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-calamansi">Founding 20 · limited slots</span>
              </div>
              <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">{peso(999)}</span>
                <span className="text-white/60">/mo for 24 months</span>
                <span className="tnum text-white/40 line-through">{peso(1999)}</span>
              </div>
              <p className="mt-3 text-[15px] text-white/70">
                For our first 20 shops: free on-site setup, menu encoding and website build (₱16,000+ value). In exchange, we ask
                for honest feedback and a short testimonial. 30-day money-back.
              </p>
              <ButtonLink href="#demo" variant="light" className="mt-6 w-full sm:w-auto">
                Claim a founding slot
              </ButtonLink>
            </Reveal>
          </div>

          <Reveal delay={120}>
            <div className="relative rounded-[28px] border border-line bg-umaga p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <BundleCol title="Sinop POS" price="₱799/mo" items={pos} />
                <BundleCol title="Sinop Presence" price="₱1,499/mo" items={presence} />
              </div>
              <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-2xl bg-paper p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="label">[ Together ]</p>
                  <p className="mt-2 font-display text-[28px] font-semibold tracking-[-0.03em]">
                    <span className="tnum">{peso(1999)}</span>
                    <span className="text-[16px] font-medium text-muted">/mo</span>
                  </p>
                </div>
                <span className="rounded-full bg-pandan-50 px-3 py-1.5 text-[13px] font-semibold text-pandan-700">
                  Save ₱299 every month
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

function BundleCol({ title, price, items }: { title: string; price: string; items: string[] }) {
  return (
    <div className="rounded-2xl bg-paper p-5">
      <p className="font-display text-[18px] font-semibold tracking-[-0.02em]">{title}</p>
      <p className="tnum text-[13px] text-muted">{price} on its own</p>
      <ul className="mt-4 space-y-2.5 text-[14px] text-ink-2">
        {items.map((i) => (
          <li key={i} className="flex gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-pandan-600" strokeWidth={2.5} />
            {i}
          </li>
        ))}
      </ul>
    </div>
  );
}
