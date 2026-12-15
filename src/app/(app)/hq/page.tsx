import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireHq } from "@/server/guards";
import { db, type BusinessDoc } from "@/server/models";
import { PLAN_IDS, PLAN_LIMITS } from "@/server/plans";
import { hqSetPlan, hqSetStatus } from "@/server/actions/hq";
import { SubmitButton } from "@/components/app/ui/form";
import { StatusBadge } from "@/components/app/ui/feedback";

export const metadata = { title: "HQ" };
export const dynamic = "force-dynamic";

const date = (d: Date) => new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeZone: "Asia/Manila" }).format(d);
const sel = "h-11 rounded-xl border border-line bg-white px-3 text-[14px]";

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
    paying: businesses.filter((b) => b.plan !== "starter").length,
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
          <div key={l} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-[13px] text-muted">{l}</p>
            <p className="tnum font-display text-[28px] font-semibold">{v}</p>
          </div>
        ))}
      </div>

      <form className="mt-6 flex gap-2">
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name or slug" className="h-11 w-full max-w-sm rounded-xl border border-line bg-white px-3.5 text-[16px]" />
        <button className="h-11 rounded-full bg-ink px-5 text-[14px] font-semibold text-white">Search</button>
      </form>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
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
                  </td>
                  <td className="px-4 py-3">
                    <form action={hqSetPlan} className="flex flex-wrap gap-2">
                      <input type="hidden" name="businessId" value={id} />
                      <select name="plan" defaultValue={b.plan} aria-label="Plan" className={sel}>
                        {PLAN_IDS.map((p) => (
                          <option key={p} value={p}>
                            {PLAN_LIMITS[p].label}
                          </option>
                        ))}
                      </select>
                      <select name="billingPeriod" defaultValue={b.billingPeriod} aria-label="Billing period" className={sel}>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                      </select>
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
