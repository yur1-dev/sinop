"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { plans } from "@/lib/site-config";
import { Accent, Container, SectionHeading, btnClass, peso } from "@/components/ui/primitives";

export function Pricing() {
  const [period, setPeriod] = useState<"weekly" | "monthly" | "yearly">("monthly");
  const annual = period === "yearly";

  return (
    <section id="pricing" className="border-t border-line bg-mist/50 py-24 md:py-32">
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            label="04 · Register pricing"
            title={
              <>
                Cheaper than <Accent>one coffee</Accent> a day.
              </>
            }
            intro="These plans are for the register (POS), per branch. No contracts. Your website is priced separately below. Prices are VAT-exclusive."
          />
          <div role="radiogroup" aria-label="Billing period" className="no-scrollbar inline-flex max-w-full shrink-0 self-start overflow-x-auto rounded-full border border-line bg-paper p-1 md:self-end">
            {([
              { v: "weekly", l: "Weekly" },
              { v: "monthly", l: "Monthly" },
              { v: "yearly", l: "Yearly · 2 months free" },
            ] as const).map((o) => (
              <button
                key={o.l}
                type="button"
                role="radio"
                aria-checked={period === o.v}
                onClick={() => setPeriod(o.v)}
                className={`min-h-11 rounded-full px-4 text-[14px] font-semibold transition ${
                  period === o.v ? "bg-ink text-on-ink" : "text-muted hover:text-ink"
                }`}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-3">
          {plans.map((p) => {
            const weekly = period === "weekly";
            const weeklyOk = weekly && p.weekly !== undefined;
            const perMonth = annual ? Math.round((p.monthly * 10) / 12) : p.monthly;
            return (
              <article
                key={p.id}
                className={`ticks relative flex flex-col rounded-md border p-7 ${p.featured ? "ticks-light" : ""} ${
                  p.featured
                    ? "border-pandan-600 bg-night-3 text-white shadow-[0_40px_80px_-40px_rgba(14,17,22,0.6)]"
                    : "border-ink/15 bg-paper"
                }`}
              >
                {p.featured && (
                  <span className="absolute right-6 top-6 rounded-full bg-calamansi px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-night">
                    Most popular
                  </span>
                )}
                <h3 className="font-display text-[22px] font-semibold tracking-[-0.02em]">{p.name}</h3>
                <p className={`mt-1 text-[14px] ${p.featured ? "text-white/60" : "text-muted"}`}>{p.blurb}</p>
                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="tnum font-display text-[44px] font-semibold leading-none tracking-[-0.04em]">
                    {p.monthly === 0 ? "Free" : weekly ? (weeklyOk ? peso(p.weekly!) : peso(p.monthly)) : peso(perMonth)}
                  </span>
                  {p.monthly > 0 && <span className={p.featured ? "text-white/60" : "text-muted"}>{weeklyOk ? "/week" : "/mo"}</span>}
                </div>
                <p className={`mt-2 h-5 text-[13px] ${p.featured ? "text-mint" : "text-pandan-600"}`}>
                  {p.monthly === 0
                    ? "Forever, 1 register"
                    : weeklyOk
                      ? "Pay week by week. Monthly costs less."
                      : weekly
                        ? "Monthly or yearly only"
                        : annual
                          ? `${peso(p.monthly * 10)} billed yearly`
                          : ""}
                </p>
                <a href="#demo" className={btnClass(p.featured ? "light" : p.id === "starter" ? "ghost" : "ink", "mt-6 w-full")}>
                  {p.cta}
                </a>
                <ul className="mt-7 space-y-3 text-[14px]">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <Check className={`mt-0.5 size-4 shrink-0 ${p.featured ? "text-mint" : "text-pandan-600"}`} strokeWidth={2.5} />
                      <span className={p.featured ? "text-white/85" : "text-ink-2"}>{f}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 text-[14px] text-muted sm:grid-cols-3">
          <p>
            <b className="text-ink">On-site setup & training:</b> ₱2,500 one-time, free on yearly plans.
          </p>
          <p>
            <b className="text-ink">Menu encoding:</b> ₱1,500 one-time. We type your menu and recipes.
          </p>
          <p>
            <b className="text-ink">Hardware:</b> sourced at cost if you need it. Tablet, printer, drawer.
          </p>
        </div>
      </Container>
    </section>
  );
}
