import { Boxes, Coffee, Globe, ReceiptText, Smartphone, Star, Vault, WifiOff } from "lucide-react";
import { Accent, Container, SectionHeading } from "@/components/ui/primitives";
import { Reveal } from "@/components/ui/reveal";

const features = [
  {
    icon: ReceiptText,
    title: "Mabilis na kaha",
    body: "Tap, customize, charge. Sizes, milk, sugar level, add-ons, dine-in or takeout, SC/PWD discount, split cash + GCash. Prints receipts and kitchen tickets on any thermal printer.",
    tag: "POS",
    span: "md:col-span-2",
    visual: "pos",
  },
  {
    icon: Boxes,
    title: "Stock that counts itself",
    body: "Set a recipe once. Every Spanish Latte sold deducts espresso, milk and syrup, and shows your real cost and margin per item.",
    tag: "Inventory",
  },
  {
    icon: Vault,
    title: "Sakto ang kaha, every night",
    body: "Open with starting cash, log paid-ins and paid-outs, close the shift. Sinop shows the variance and who voided what.",
    tag: "Cash control",
  },
  {
    icon: Smartphone,
    title: "Bantay kahit wala ka",
    body: "Live sales, cash on hand, voids and low stock on your phone. Add it to your home screen like an app.",
    tag: "Owner app",
  },
  {
    icon: WifiOff,
    title: "Nawalan ng Wi-Fi? Tuloy ang benta.",
    body: "Keep selling and printing offline. Sinop syncs everything once you're back online.",
    tag: "Offline",
  },
  {
    icon: Globe,
    title: "Hanapin ka sa Google",
    body: "A website with your menu synced from the POS, Google Business Profile done right, and an online ordering link with a table QR.",
    tag: "Online presence",
    span: "md:col-span-2",
    visual: "web",
  },
];

export function Features() {
  return (
    <section id="features" className="border-t border-line py-24 md:py-32">
      <Container>
        <SectionHeading
          label="01 · Features"
          title={
            <>
              Everything the counter needs. <Accent>Nothing</Accent> it doesn&apos;t.
            </>
          }
          intro="Sinop does fewer things than the big POS brands, and does them well enough that your staff learns it in one afternoon."
        />
        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 80} className={f.span ?? ""}>
              <article className="ticks group flex h-full flex-col rounded-md border border-ink/15 bg-paper p-6 transition duration-300 hover:shadow-[0_24px_60px_-30px_rgba(14,17,22,0.25)] md:p-7">
                <div className="flex items-center justify-between">
                  <span className="inline-flex size-11 items-center justify-center rounded-lg border border-ink/15 bg-mist/60 text-ink transition group-hover:bg-pandan-50 group-hover:text-pandan-600">
                    <f.icon className="size-5" strokeWidth={1.5} />
                  </span>
                  <span className="label !text-ink">{`0${i + 1} · ${f.tag}`}</span>
                </div>
                <h3 className="mt-6 font-display text-[22px] font-semibold leading-tight tracking-[-0.02em]">{f.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{f.body}</p>
                {f.visual === "pos" && <PosVisual />}
                {f.visual === "web" && <WebVisual />}
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}

function PosVisual() {
  return (
    <div aria-hidden className="mt-6 flex flex-wrap gap-2">
      {["Regular", "Large +₱20", "Oat milk +₱25", "Less sweet", "Extra shot +₱30", "Iced"].map((c, i) => (
        <span
          key={c}
          className={`rounded-sm border px-3 py-1.5 text-[13px] ${
            i === 1 || i === 2 ? "border-pandan-600 bg-pandan-50 text-pandan-700" : "border-line text-ink-2"
          }`}
        >
          {c}
        </span>
      ))}
    </div>
  );
}

function WebVisual() {
  return (
    <div aria-hidden className="mt-6 flex items-center gap-3 rounded-lg border border-line bg-mist/60 p-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-pandan-700"><Coffee className="size-5" strokeWidth={1.5} /></div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">Kape ni Ate · Cabanatuan</p>
        <p className="flex items-center gap-1 truncate text-[12px] text-muted"><Star className="size-3 fill-current" /> 4.8 (126) · Café · Open until 10 PM</p>
      </div>
      <span className="hidden rounded-sm bg-ink px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-white sm:inline">Order online</span>
    </div>
  );
}
