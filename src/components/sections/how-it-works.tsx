import { Accent, Container, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

const steps = [
  {
    n: "01",
    title: "Libreng check-up",
    body: "We visit your shop, look at how you sell today, and check your Google Maps listing. No pitch until we understand your counter.",
  },
  {
    n: "02",
    title: "Setup in one day",
    body: "We encode your menu and recipes, connect your printer and tablet, set up GCash/Maya QR, and train your staff on the spot.",
  },
  {
    n: "03",
    title: "Run, then relax",
    body: "Watch sales from your phone. We check in weekly for the first month, and we're a Messenger message away after that.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-gabi relative overflow-hidden py-24 text-white md:py-32">
      <Container>
        <SectionHeading
          dark
          label="02 · How it works"
          title={
            <>
              We won't leave you <Accent>with a manual.</Accent>
            </>
          }
          intro="Most POS companies ship you a login. We show up."
        />
        <ol className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 100}>
              <div className="ticks ticks-light h-full rounded-md border border-white/[0.12] bg-white/[0.03] p-7">
                <div className="flex items-center gap-3"><span className="font-mono text-[12px] tracking-[0.08em] text-mint">STEP {s.n}</span><span aria-hidden className="h-px flex-1 bg-white/15" /></div>
                <h3 className="mt-8 font-display text-[24px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/65">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
