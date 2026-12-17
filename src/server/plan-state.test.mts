// Run: node --experimental-strip-types src/server/plan-state.test.mts
import assert from "node:assert/strict";
// @ts-ignore -- Node needs the .ts extension to run this file directly
import { addPeriod, planState, trialEnd } from "./plan-state.ts";

const now = new Date("2026-03-10T00:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 86_400_000);
const plan = (b: Parameters<typeof planState>[0]) => planState(b, now).plan;

assert.equal(plan({}), "starter");
assert.equal(plan({ plan: "starter", trialEndsAt: days(3) }), "growth");
assert.equal(plan({ plan: "starter", trialEndsAt: days(-1) }), "starter");
assert.equal(planState({ trialEndsAt: trialEnd(now) }, now).daysLeft, 7);
assert.equal(plan({ plan: "pro" }), "pro"); // set by hand: no end date
assert.equal(plan({ plan: "pro", paidUntil: days(-2) }), "pro"); // inside grace
assert.equal(plan({ plan: "pro", paidUntil: days(-4) }), "starter");
assert.equal(plan({ plan: "pro", paidUntil: days(-4), trialEndsAt: days(1) }), "growth");
assert.equal(addPeriod(days(5), "weekly", now).toISOString(), days(12).toISOString());
assert.equal(addPeriod(days(-9), "weekly", now).toISOString(), days(7).toISOString());
assert.equal(addPeriod(null, "monthly", new Date("2026-01-31T00:00:00Z")).toISOString().slice(0, 10), "2026-02-28");
assert.equal(addPeriod(null, "yearly", now).toISOString().slice(0, 10), "2027-03-10");
console.log("plan rules ok");
