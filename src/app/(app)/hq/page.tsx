import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireHq } from "@/server/guards";
import { db, type BusinessDoc } from "@/server/models";
import { PLAN_IDS, PLAN_LIMITS } from "@/server/plans";
import { planState } from "@/server/plan-state";
import { hqAnswerRequest, hqSetPlan, hqSetStatus } from "@/server/actions/hq";
import { Select, SubmitButton } from "@/components/app/ui/form";
import { StatusBadge } from "@/components/app/ui/feedback";

export const metadata = { title: "HQ" };
export const dynamic = "force-dynamic";

const date = (d: Date) => new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(d);

export default async function HqPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireHq();
  const { q = "" } = await searchParams;
  const { Business, Staff, Register, User } = await db();
  const term = q.trim().slice(0, 60).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = term ? { $or: [{ name: new RegExp(term, "i") }, { slug: new RegExp(term, "i") }] } : {};
  const businesses = await Business.find(filter).sort({ createdAt: -1 }).limit(200).lean<BusinessDoc[]>();

  const rows = await Promise.all(
    businesses.map(async (b) => {
      const [staff, registers, owner] = await Promise.all([
        Staff.countDocuments({ businessId: b._id, active: true }),
        Register.countDocuments({ businessId: b._id }),
        User.findOne({ businessId: b._id, role: "owner" }).lean<{ email: string; name: string }>(),
      ]);
      return { b, staff, registers, owner };
    }),
  );
  const totals = {
    all: businesses.length,
    paying: businesses.filter((b) => planState(b).source === "paid").length,
    suspended: businesses.filter((b) => b.status === "suspended").length,
  };

  return (
    <main className="mx-auto min-h-dvh max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/app" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Back office
      </Link>
      <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em]">Sinop HQ</h1>
      <p className="text-[15px] text-muted">Every business on Sinop. Plan changes and holds are logged.</p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        {[
          ["Businesses", totals.all],
          ["Paying", totals.paying],
          ["On hold", totals.suspended],
        ].map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-line bg-paper p-4">
            <p className="text-[13px] text-muted">{l}</p>
            <p className="tnum font-display text-[28px] font-semibold">{v}</p>
          </div>
        ))}
      </div>

      {businesses.some((b) => b.upgradeRequest?.plan) && (
        <section aria-label="Upgrade requests" className="mt-6 space-y-3">
          <h2 className="font-display text-[20px] font-semibold">Waiting for you</h2>
          {businesses
            .filter((b) => b.upgradeRequest?.plan)
            .map((b) => {
              const r = b.upgradeRequest!;
              return (
                <form key={String(b._id)} action={hqAnswerRequest} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning bg-paper p-4">
                  <input type="hidden" name="businessId" value={String(b._id)} />
                  <div className="min-w-0 text-[14px]">
                    <p className="font-semibold">
                      {b.name} · {PLAN_LIMITS[r.plan as keyof typeof PLAN_LIMITS]?.label} {r.period}
                    </p>
                    <p className="text-muted">
                      {r.phone}
                      {r.ref && ` · GCash ref ${r.ref}`} · {date(r.at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <SubmitButton size="md" name="answer" value="approve">Payment received</SubmitButton>
                    <SubmitButton size="md" variant="quiet" name="answer" value="dismiss">Dismiss</SubmitButton>
                  </div>
                </form>
              );
            })}
        </section>
      )}

      <form className="mt-6 flex gap-2">
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name or slug" className="h-11 w-full max-w-sm rounded-xl border border-line bg-paper px-3.5 text-[16px]" />
        <button className="h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink">Search</button>
      </form>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full min-w-[880px] text-left text-[14px]">
          <thead className="border-b border-line text-[12px] uppercase tracking-[0.06em] text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Business</th>
              <th className="px-4 py-3 font-semibold">Owner</th>
              <th className="px-4 py-3 font-semibold">Usage</th>
              <th className="px-4 py-3 font-semibold">Plan</th>
              <th className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ b, staff, registers, owner }) => {
              const id = String(b._id);
              return (
                <tr key={id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{b.name}</p>
                    <p className="text-[12px] text-muted">
                      {b.slug} · {b.type} · since {date(b.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{owner?.name ?? "—"}</p>
                    <p className="text-[12px] text-muted">{owner?.email}</p>
                  </td>
                  <td className="tnum whitespace-nowrap px-4 py-3 text-muted">
                    {registers} reg · {staff} staff
                    <span className="block text-[12px]">
                      {planState(b).source === "trial" ? `Trial, ${planState(b).daysLeft}d left` : b.paidUntil ? `Paid to ${date(b.paidUntil)}` : ""}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <form action={hqSetPlan} className="flex flex-wrap gap-2">
                      <input type="hidden" name="businessId" value={id} />
                      <Select inline compact name="plan" defaultValue={b.plan} aria-label="Plan">
                        {PLAN_IDS.map((p) => (
                          <option key={p} value={p}>
                            {PLAN_LIMITS[p].label}
                          </option>
                        ))}
                      </Select>
                      <Select inline compact name="billingPeriod" defaultValue={b.billingPeriod} aria-label="Billing period">
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                      </Select>
                      <SubmitButton size="md" variant="ghost">Save</SubmitButton>
                    </form>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === "active" ? <StatusBadge status="success">Active</StatusBadge> : <StatusBadge status="warning">On hold</StatusBadge>}
                      <form action={hqSetStatus}>
                        <input type="hidden" name="businessId" value={id} />
                        <input type="hidden" name="status" value={b.status === "active" ? "suspended" : "active"} />
                        <SubmitButton size="md" variant="quiet">{b.status === "active" ? "Put on hold" : "Reactivate"}</SubmitButton>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </main>
  );
}
