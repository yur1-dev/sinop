// Plan limits, enforced on the server. Keep in sync with the pricing page (src/lib/site-config.ts).
export type PlanId = "starter" | "growth" | "pro";

export type PlanLimits = {
  label: string;
  registers: number;
  staff: number;
  items: number;
  /** How many days back reports can look. Infinity = full history. */
  reportDays: number;
  onlineOrdering: boolean;
  inventory: boolean;
};

export const PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  starter: { label: "Starter", registers: 1, staff: 2, items: 50, reportDays: 7, onlineOrdering: false, inventory: false },
  growth: { label: "Growth", registers: 2, staff: 10, items: Infinity, reportDays: Infinity, onlineOrdering: true, inventory: true },
  pro: { label: "Pro", registers: 5, staff: Infinity, items: Infinity, reportDays: Infinity, onlineOrdering: true, inventory: true },
};

export const PLAN_IDS = Object.keys(PLAN_LIMITS) as PlanId[];

export function limitsFor(plan: string): PlanLimits {
  return PLAN_LIMITS[(plan in PLAN_LIMITS ? plan : "starter") as PlanId];
}

export function fmtLimit(n: number): string {
  return Number.isFinite(n) ? String(n) : "Unlimited";
}
