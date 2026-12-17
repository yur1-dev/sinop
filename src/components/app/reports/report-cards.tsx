import { AlertTriangle, BadgePercent, CheckCircle2, ChevronDown, Clock } from "lucide-react";
import { dayLabel } from "@/lib/report-range";
import { peso } from "@/lib/money";
import { CloseShiftFromOffice } from "./close-shift";

export function DiscountRows({ rows }: { rows: { kind: string; label: string; off: string; orders: number; amount: number }[] }) {
  if (rows.length === 0) return <p className="text-[14px] text-muted">No discounts given.</p>;
  return (
    <ul className="space-y-2">
      {rows.map((d) => (
        <li key={d.kind} className="flex items-center gap-3 rounded-2xl bg-mist p-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pandan-600/15 text-pandan-500">
            <BadgePercent className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-tight">{d.label}</span>
            <span className="block text-[13px] text-muted">
              {d.off && `${d.off} · `}
              {d.orders} {d.orders === 1 ? "order" : "orders"}
            </span>
          </span>
          <span className="tnum shrink-0 text-[16px] font-semibold">{peso(d.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

// Three hues that stay apart for colour-blind readers; every bar also has its name and amount written out.
const PAY = [
  { key: "cash", label: "Cash", color: "#199e70" },
  { key: "gcash", label: "GCash", color: "#3987e5" },
  { key: "maya", label: "Maya", color: "#c98500" },
] as const;

type Day = { day: string; orders: number; sales: number; cash: number; gcash: number; maya: number; discounts: number };

/** One card per day: the total up front, how it was paid underneath. */
export function DailyClose({ days }: { days: Day[] }) {
  return (
    <ul className="space-y-2">
      {days.map((d, i) =>
        d.orders === 0 ? (
          <li key={d.day} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-line px-4 text-[14px] text-muted">
            <span>{dayLabel(d.day, "long")}</span>
            <span>No sales</span>
          </li>
        ) : (
          <li key={d.day}>
            <details open={i === 0} className="group rounded-2xl bg-mist">
              <summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{dayLabel(d.day, "long")}</span>
                    <span className="block text-[13px] text-muted">
                      {d.orders} {d.orders === 1 ? "order" : "orders"}
                    </span>
                  </span>
                  <span className="tnum font-display text-[19px] font-semibold">{peso(d.sales)}</span>
                  <ChevronDown className="size-4 shrink-0 text-subtle transition group-open:rotate-180" aria-hidden />
                </span>
                <span className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
                  {PAY.filter((p) => d[p.key] > 0).map((p) => (
                    <span key={p.key} style={{ flexGrow: d[p.key], background: p.color }} />
                  ))}
                </span>
              </summary>
              <dl className="space-y-2 border-t border-line px-4 py-3 text-[14px]">
                {PAY.map((p) => (
                  <div key={p.key} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
                    <dt className="flex-1">{p.label}</dt>
                    <dd className="tnum font-semibold">{peso(d[p.key])}</dd>
                  </div>
                ))}
                {d.discounts > 0 && (
                  <div className="flex items-center gap-2 text-muted">
                    <span className="size-2.5" aria-hidden />
                    <dt className="flex-1">Discounts given</dt>
                    <dd className="tnum">{peso(d.discounts)}</dd>
                  </div>
                )}
              </dl>
            </details>
          </li>
        ),
      )}
    </ul>
  );
}

type Shift = {
  id: string;
  register: string;
  status: string;
  openedBy: string;
  openedAt: string;
  closedAt?: string | null;
  openingCash: number;
  moved: number;
  expected: number;
  counted: number | null;
  variance: number | null;
  summary: { sales: number; orders: number };
};

const clock = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function result(s: Shift) {
  if (s.status === "open") return { Icon: Clock, text: "Still open", look: "bg-pandan-600/15 text-pandan-500" };
  if (s.variance === null) return { Icon: Clock, text: "Closed", look: "bg-mist text-muted" };
  if (s.variance === 0) return { Icon: CheckCircle2, text: "Cash matches", look: "bg-pandan-600/15 text-pandan-500" };
  return { Icon: AlertTriangle, text: `${peso(Math.abs(s.variance))} ${s.variance < 0 ? "short" : "over"}`, look: s.variance < 0 ? "bg-danger/15 text-danger" : "bg-warning/15 text-warning" };
}

/** Did the drawer match? Answered first, then the sums behind it. */
export function ShiftCards({ shifts }: { shifts: Shift[] }) {
  if (shifts.length === 0) return <p className="text-[14px] text-muted">No shifts in this period.</p>;
  return (
    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {shifts.map((s) => {
        const r = result(s);
        const rows = [
          { label: `Sales (${s.summary.orders} ${s.summary.orders === 1 ? "order" : "orders"})`, value: peso(s.summary.sales) },
          { label: "Starting cash", value: peso(s.openingCash) },
          ...(s.moved ? [{ label: s.moved > 0 ? "Cash added" : "Cash taken out", value: peso(Math.abs(s.moved)) }] : []),
          { label: "Should be in drawer", value: peso(s.expected) },
          ...(s.counted === null ? [] : [{ label: "Counted", value: peso(s.counted) }]),
        ];
        return (
          <li key={s.id} className="overflow-hidden rounded-2xl bg-mist">
            <div className={`flex min-h-12 items-center gap-2 px-4 text-[15px] font-bold ${r.look}`}>
              <r.Icon className="size-5" aria-hidden />
              {r.text}
            </div>
            <div className="p-4">
              <p className="text-[15px] font-semibold">
                {s.openedBy} · {s.register}
              </p>
              <p className="text-[13px] text-muted">
                {clock(s.openedAt)} to {s.closedAt ? clock(s.closedAt) : "now"}
              </p>
              <dl className="mt-3 space-y-1.5 text-[14px]">
                {rows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-3">
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="tnum font-semibold">{row.value}</dd>
                  </div>
                ))}
              </dl>
              {s.status === "open" && <CloseShiftFromOffice shiftId={s.id} who={s.openedBy} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
