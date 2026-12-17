// Which plan a business really has right now: what they paid for, else the free trial, else Starter. Pure, so it's easy to test.
import type { PlanId } from "./plans";

export const TRIAL_DAYS = 7;
/** Days a paid plan keeps working after it ends, so a late payment doesn't stop a shop mid-week. */
export const GRACE_DAYS = 3;
const DAY = 86_400_000;

export type Period = "weekly" | "monthly" | "yearly";
export type PlanFields = { plan?: string | null; paidUntil?: Date | null; trialEndsAt?: Date | null };
export type PlanState = {
  plan: PlanId;
  source: "paid" | "trial" | "starter";
  /** When the paid time or trial ends. null = no end date (Starter, or a plan HQ set by hand). */
  endsAt: Date | null;
  daysLeft: number | null;
};

const daysUntil = (d: Date, now: Date) => Math.max(0, Math.ceil((d.getTime() - now.getTime()) / DAY));

export function planState(b: PlanFields, now = new Date()): PlanState {
  const paid = b.plan === "growth" || b.plan === "pro" ? b.plan : null;
  if (paid && (!b.paidUntil || b.paidUntil.getTime() + GRACE_DAYS * DAY > now.getTime())) {
    return { plan: paid, source: "paid", endsAt: b.paidUntil ?? null, daysLeft: b.paidUntil ? daysUntil(b.paidUntil, now) : null };
  }
  if (b.trialEndsAt && b.trialEndsAt > now) {
    return { plan: "growth", source: "trial", endsAt: b.trialEndsAt, daysLeft: daysUntil(b.trialEndsAt, now) };
  }
  return { plan: "starter", source: "starter", endsAt: null, daysLeft: null };
}

export function trialEnd(now = new Date()): Date {
  return new Date(now.getTime() + TRIAL_DAYS * DAY);
}

/** End of a new paid period. Renewing early adds to the time left. */
export function addPeriod(from: Date | null | undefined, period: Period, now = new Date()): Date {
  const d = new Date(from && from > now ? from : now);
  if (period === "weekly") d.setUTCDate(d.getUTCDate() + 7);
  else {
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + (period === "yearly" ? 12 : 1));
    if (d.getUTCDate() !== day) d.setUTCDate(0); // 31 Jan + 1 month = end of February
  }
  return d;
}
