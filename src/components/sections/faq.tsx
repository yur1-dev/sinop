import { Plus } from "lucide-react";
import { faqs } from "@/lib/site-config";
import { Accent, Container, SectionHeading } from "@/components/ui/primitives";

export function Faq() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section id="faq" className="border-t border-line py-24 md:py-32">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading
          label="07 · FAQ"
          title={
            <>
              Mga tanong <Accent>bago mag-sign up.</Accent>
            </>
          }
          intro="Wala dito ang tanong mo? Message us. A real person answers."
        />
        <div className="divide-y divide-line border-y border-line">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-6 py-5 font-display text-[18px] font-semibold tracking-[-0.015em]">
                {f.q}
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-line transition duration-300 group-open:rotate-45 group-open:bg-ink group-open:text-white">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </section>
  );
}
