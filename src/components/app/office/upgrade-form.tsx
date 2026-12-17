"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { requestUpgrade } from "@/server/actions/billing";
import { SubmitButton } from "@/components/app/ui/form";
import type { ActionState } from "@/server/validate";

export type PlanChoice = { id: "growth" | "pro"; name: string; weekly?: number; monthly: number; features: string[] };

const PERIODS = [
  { id: "weekly", label: "Weekly", per: "a week" },
  { id: "monthly", label: "Monthly", per: "a month" },
  { id: "yearly", label: "Yearly", per: "a year" },
] as const;

const money = (n: number) => `₱${n.toLocaleString("en-PH")}`;
const field = "h-12 w-full rounded-xl border border-line bg-paper px-3.5 text-[16px]";

export function UpgradeForm({ choices, payTo }: { choices: PlanChoice[]; payTo: string }) {
  const [state, action] = useActionState<ActionState, FormData>(requestUpgrade, { ok: false });
  const [plan, setPlan] = useState<PlanChoice["id"]>("growth");
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("yearly");
  const chosen = choices.find((c) => c.id === plan)!;
  const price = (c: PlanChoice, p: string) => (p === "yearly" ? c.monthly * 10 : p === "weekly" ? (c.weekly ?? null) : c.monthly);
  const periods = PERIODS.filter((p) => price(chosen, p.id) !== null);
  const active = periods.some((p) => p.id === period) ? period : "monthly";
  const total = price(chosen, active)!;

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="period" value={active} />

      <div role="group" aria-label="How often you pay" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-mist p-1">
        {periods.map((p) => (
          <button key={p.id} type="button" aria-pressed={active === p.id} onClick={() => setPeriod(p.id)} className={`min-h-11 flex-1 whitespace-nowrap rounded-full px-3 text-[14px] font-semibold ${active === p.id ? "bg-ink text-on-ink" : "text-muted"}`}>
            {p.label}
            {p.id === "yearly" && <span className="ml-1 text-[11px] font-medium opacity-70">2 months free</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {choices.map((c) => {
          const on = c.id === plan;
          const p = price(c, active) ?? c.monthly;
          return (
            <button key={c.id} type="button" aria-pressed={on} onClick={() => setPlan(c.id)} className={`rounded-2xl border bg-paper p-5 text-left transition ${on ? "border-pandan-600 ring-2 ring-pandan-600" : "border-line"}`}>
              <span className="block text-[16px] font-semibold">{c.name}</span>
              <span className="tnum mt-1 block font-display text-[30px] font-semibold tracking-[-0.03em]">{money(p)}</span>
              <span className="text-[13px] text-muted">{PERIODS.find((x) => x.id === (price(c, active) === null ? "monthly" : active))!.per}</span>
              <span className="mt-4 block space-y-1.5">
                {c.features.map((f) => (
                  <span key={f} className="flex gap-2 text-[14px]">
                    <Check className="mt-0.5 size-4 shrink-0 text-pandan-600" aria-hidden /> {f}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-3 rounded-2xl border border-line bg-paper p-5">
        <p className="text-[15px]">
          {payTo ? (
            <>
              Send <b className="tnum">{money(total)}</b> by GCash to <b>{payTo}</b>, then enter the reference number.
            </>
          ) : (
            <>
              Leave your number and we&apos;ll send you how to pay <b className="tnum">{money(total)}</b>.
            </>
          )}
        </p>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium">Your mobile number</span>
          <input name="phone" type="tel" inputMode="tel" required maxLength={20} placeholder="0917 123 4567" className={field} />
        </label>
        {payTo && (
          <label className="block">
            <span className="mb-1 block text-[13px] font-medium">GCash reference number</span>
            <input name="ref" inputMode="numeric" required maxLength={40} className={field} />
          </label>
        )}
        {state.error && <p role="alert" className="text-[14px] text-danger">{state.error}</p>}
        {state.ok && <p role="status" className="text-[14px] text-pandan-700">{state.message}</p>}
        <SubmitButton size="lg" className="w-full">
          {payTo ? "I've paid" : `Upgrade to ${chosen.name}`}
        </SubmitButton>
      </div>
    </form>
  );
}
