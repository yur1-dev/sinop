import { Coffee, CupSoda, Croissant, ShoppingBag } from "lucide-react";
import { Accent, Container, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

const now = [
  { Icon: Coffee, code: "A", title: "Cafés & restaurants", body: "Modifiers, add-ons, table orders, kitchen tickets, recipes for every ulam.", tags: ["Modifiers", "Kitchen tickets", "Recipes"] },
  { Icon: ShoppingBag, code: "B", title: "Retail & boutiques", body: "Item list, stock counts, discounts and receipts. Barcode scanning is coming.", tags: ["Stock counts", "Discounts"] },
  { Icon: CupSoda, code: "C", title: "Milk tea & food kiosks", body: "Fast counter, small staff, one tablet. Starter is free.", tags: ["1 tablet", "Free plan"] },
  { Icon: Croissant, code: "D", title: "Bakeries & food shops", body: "Batch items, daily stock, pre-orders through your website.", tags: ["Daily stock", "Pre-orders"] },
];

const soon = ["Salons & barbershops", "Clinics", "Multi-branch & franchises"];

export function WhoFor() {
  return (
    <section id="who" className="border-t border-ink/15 py-24 md:py-32">
      <Container>
        <SectionHeading
          label="03 · Who it's for"
          title={
            <>
              Made for the shop where the owner <Accent>still works the counter.</Accent>
            </>
          }
          intro="One or two branches, two to ten staff, and an owner who wants to stop counting cash at midnight."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {now.map((s, i) => (
            <Reveal key={s.title} delay={i * 70}>
              <div className="ticks flex h-full flex-col rounded-md border border-ink/15 bg-white p-6">
                <div className="flex items-start justify-between">
                  <span className="inline-flex size-12 items-center justify-center rounded-lg border border-ink/15 bg-mist/60 text-ink">
                    <s.Icon className="size-6" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="label !text-ink">{s.code}</span>
                </div>
                <h3 className="mt-8 font-display text-[20px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 flex-1 text-[14px] leading-relaxed text-muted">{s.body}</p>
                <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
                  {s.tags.map((t) => (
                    <span key={t} className="rounded-sm border border-ink/15 px-1.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-ink-2">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="label mr-2">[ Coming next ]</span>
          {soon.map((s) => (
            <span key={s} className="rounded-sm border border-dashed border-ink/25 px-3 py-1.5 text-[13px] text-muted">
              {s}
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
