import { Check, Lock } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { plans, siteConfig } from "@/lib/site-config";

export type SampleRow = { a: string; b: string; tag?: string; tone?: "ok" | "warn" };

/**
 * Shown instead of a feature the shop's plan doesn't include. It says clearly that it is locked,
 * what it does, what it costs, and shows a faded sample so the person can picture it. One look for every locked page.
 */
export function LockedFeature({
  title,
  intro,
  Icon,
  plan = "growth",
  points,
  sample,
  sampleTitle,
  compact,
}: {
  title: string;
  intro: string;
  Icon: LucideIcon;
  plan?: "growth" | "pro";
  points: string[];
  sample?: SampleRow[];
  sampleTitle?: string;
  compact?: boolean;
}) {
  const p = plans.find((x) => x.id === plan)!;
  const price = `₱${p.monthly.toLocaleString("en-PH")}/mo`;
  return (
    <section className={`grid gap-4 ${compact || !sample ? "" : "lg:grid-cols-[1.05fr_1fr]"}`} aria-label={`${title} is locked`}>
      <div className="ticks rounded-md border border-ink/15 bg-paper p-6 sm:p-8" style={{ ["--tick" as string]: "#0e1116" }}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-on-ink">
            <Lock className="size-3" aria-hidden /> Locked
          </span>
          <span className="label">On the {p.name} plan · {price}</span>
        </div>
        <div className="mt-6 flex items-start gap-4">
          <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-pandan-50 text-pandan-700">
            <Icon className="size-6" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.03em] sm:text-[28px]">{title}</h2>
            <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-muted">{intro}</p>
          </div>
        </div>
        <ul className="mt-6 space-y-3 border-t border-line pt-6 text-[15px]">
          {points.map((t) => (
            <li key={t} className="flex gap-3">
              <Check className="mt-0.5 size-[18px] shrink-0 text-pandan-600" strokeWidth={2.5} aria-hidden />
              <span className="text-ink-2">{t}</span>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a
            href={siteConfig.contact.messenger}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-pandan-600 px-6 text-[15px] font-semibold text-white shadow-[0_8px_24px_-10px_rgba(15,122,101,0.6)] transition hover:bg-pandan-700"
          >
            Message Sinop to upgrade
          </a>
          <a
            href={`${siteConfig.url}/#pricing`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-line px-6 text-[15px] font-semibold text-ink transition hover:border-ink/25"
          >
            Compare plans
          </a>
        </div>
        <p className="mt-4 text-[13px] text-subtle">Your current plan stays as it is. Upgrading unlocks this page right away.</p>
      </div>

      {sample && !compact && (
        <div aria-hidden className="relative min-h-[280px] overflow-hidden rounded-md border border-dashed border-ink/20 bg-mist/60 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="label">{sampleTitle ?? "Sample"}</span>
            <span className="label">Sample data</span>
          </div>
          <ul className="mt-4 space-y-2">
            {sample.map((r) => (
              <li key={r.a} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-3.5 py-3 opacity-80">
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold">{r.a}</span>
                  <span className="block truncate text-[12px] text-muted">{r.b}</span>
                </span>
                {r.tag && (
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${r.tone === "warn" ? "bg-[#fdf1dc] text-[#8a5a0f]" : "bg-pandan-50 text-pandan-700"}`}>{r.tag}</span>
                )}
              </li>
            ))}
          </ul>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-mist via-mist/80 to-transparent" />
          <span className="absolute bottom-5 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-semibold text-on-ink shadow-lg">
            <Lock className="size-4" /> Unlock with {p.name}
          </span>
        </div>
      )}
    </section>
  );
}
