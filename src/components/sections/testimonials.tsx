import { Quote } from "lucide-react";
import { Accent, Container, SectionHeading } from "@/components/ui/primitives";

// PLACEHOLDER — replace with real founding-customer quotes (with written consent).
// Never publish invented testimonials; these slots are labeled as open on purpose.
const slots = [
  { biz: "Founding business #1", place: "Cabanatuan City" },
  { biz: "Founding business #2", place: "Nueva Ecija" },
  { biz: "Founding business #3", place: "Central Luzon" },
];

export function Testimonials() {
  return (
    <section className="border-t border-line bg-mist/50 py-24 md:py-32">
      <Container>
        <SectionHeading
          label="06 · Kuwento ng may-ari"
          title={
            <>
              Your shop&apos;s story <Accent>could be here.</Accent>
            </>
          }
          intro="We're onboarding our first 20 founding shops now. Their honest reviews will live on this page."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {slots.map((s) => (
            <figure key={s.biz} className="flex h-full flex-col rounded-2xl border border-dashed border-ink/15 bg-white p-7">
              <Quote className="size-6 text-subtle" />
              <blockquote className="mt-5 flex-1 font-display text-[19px] leading-snug tracking-[-0.01em] text-subtle">
                &ldquo;Reserved for a founding member&apos;s review after their first month on Sinop.&rdquo;
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span className="size-10 rounded-full bg-mist" aria-hidden />
                <span>
                  <span className="block text-[14px] font-semibold text-ink-2">{s.biz}</span>
                  <span className="block text-[13px] text-subtle">{s.place}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
