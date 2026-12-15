import { Accent, Container, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

const now = [
  { emoji: "☕", title: "Cafés & restaurants", body: "Modifiers, add-ons, table orders, kitchen tickets, recipes for every ulam." },
  { emoji: "🛍️", title: "Retail & boutiques", body: "Item list, stock counts, discounts and receipts. Barcode scanning is coming." },
  { emoji: "🧋", title: "Milk tea & food kiosks", body: "Fast counter, small staff, one tablet. Starter is free." },
  { emoji: "🥐", title: "Bakeries & food shops", body: "Batch items, daily stock, pre-orders through your website." },
];

const soon = ["Salons & barbershops", "Clinics", "Multi-branch & franchises"];

export function WhoFor() {
  return (
    <section id="who" className="border-t border-line py-24 md:py-32">
      <Container>
        <SectionHeading
          label="03 · Para kanino"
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
              <div className="h-full rounded-2xl border border-line bg-mist/50 p-6">
                <span className="text-[28px]" aria-hidden>
                  {s.emoji}
                </span>
                <h3 className="mt-5 font-display text-[19px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="label mr-2">[ Coming next ]</span>
          {soon.map((s) => (
            <span key={s} className="rounded-full border border-dashed border-line px-3 py-1.5 text-[13px] text-muted">
              {s}
            </span>
          ))}
        </div>
      </Container>
    </section>
  );
}
