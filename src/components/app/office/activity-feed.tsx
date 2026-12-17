"use client";

import { useState } from "react";
import { Banknote, Boxes, Clock3, Globe, MonitorSmartphone, ReceiptText, ShieldCheck, Ticket, UtensilsCrossed, Users, type LucideIcon } from "lucide-react";

export type Kind = "sales" | "shifts" | "menu" | "online" | "team" | "account";
export type FeedRow = { id: string; kind: Kind; icon: string; title: string; who: string; detail: string; amount: string; time: string; day: string };

const ICONS: Record<string, LucideIcon> = { receipt: ReceiptText, cash: Banknote, shift: Clock3, menu: UtensilsCrossed, stock: Boxes, voucher: Ticket, online: Globe, team: Users, register: MonitorSmartphone, account: ShieldCheck };
const TONE: Record<Kind, string> = {
  sales: "bg-pandan-600/15 text-pandan-500",
  shifts: "bg-pandan-600/15 text-pandan-500",
  menu: "bg-pandan-600/15 text-pandan-500",
  online: "bg-pandan-600/15 text-pandan-500",
  team: "bg-pandan-600/15 text-pandan-500",
  account: "bg-pandan-600/15 text-pandan-500",
};
const FILTERS: { id: Kind | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sales", label: "Sales" },
  { id: "shifts", label: "Shifts" },
  { id: "menu", label: "Menu and stock" },
  { id: "online", label: "Online" },
  { id: "team", label: "Team" },
  { id: "account", label: "Account" },
];

export function ActivityFeed({ rows }: { rows: FeedRow[] }) {
  const [filter, setFilter] = useState<Kind | "all">("all");
  const shown = filter === "all" ? rows : rows.filter((r) => r.kind === filter);
  const days = [...new Set(shown.map((r) => r.day))];
  const used = FILTERS.filter((f) => f.id === "all" || rows.some((r) => r.kind === f.id));

  return (
    <div className="space-y-5">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {used.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`h-11 shrink-0 rounded-full px-4 text-[14px] font-semibold transition ${filter === f.id ? "bg-ink text-on-ink" : "bg-paper text-ink-2 ring-1 ring-line"}`}>
            {f.label}
          </button>
        ))}
      </div>
      <div key={filter} className="animate-[fade_200ms_ease-out] space-y-6">
        {days.map((day) => (
          <section key={day} aria-label={day}>
            <h2 className="mb-2 text-[13px] font-semibold text-muted">{day}</h2>
            <ul className="overflow-hidden rounded-3xl border border-line bg-paper">
              {shown
                .filter((r) => r.day === day)
                .map((r) => {
                  const Icon = ICONS[r.icon] ?? ShieldCheck;
                  return (
                    <li key={r.id} className="flex items-center gap-3 border-b border-line px-4 py-3.5 last:border-b-0">
                      <span className={`inline-flex size-11 shrink-0 items-center justify-center rounded-2xl ${TONE[r.kind]}`}>
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold leading-snug">{r.title}</span>
                        <span className="block truncate text-[13px] text-muted">
                          {r.who}
                          {r.detail && `, ${r.detail}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        {r.amount && <span className="tnum block text-[14px] font-semibold">{r.amount}</span>}
                        <span className="tnum block text-[12px] text-subtle">{r.time}</span>
                      </span>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
