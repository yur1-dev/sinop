"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createVoucher, deleteVoucher, setVoucherActive } from "@/server/actions/vouchers";
import { peso } from "@/lib/money";
import { Button } from "@/components/app/ui/button";
import { EmptyState, StatusBadge } from "@/components/app/ui/feedback";
import { Field, FormMessage, Panel, Select, SubmitButton, inputClass } from "@/components/app/ui/form";

export type VoucherRow = { id: string; code: string; kind: "percent" | "amount"; value: number; minSpend: number; maxUses: number; uses: number; active: boolean; expiresAt: string | null; expired: boolean };
const day = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));

export function VoucherManager({ rows, canEdit }: { rows: VoucherRow[]; canEdit: boolean }) {
  const [state, action] = useActionState(createVoucher, {});
  const [kind, setKind] = useState<"percent" | "amount">("percent");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="space-y-6">
      {canEdit && (
        <Panel title="New voucher">
          <form action={action} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Code" hint="Letters and numbers. Cashiers type this."><input name="code" required maxLength={20} autoCapitalize="characters" className={`${inputClass} uppercase`} placeholder="WELCOME10" /></Field>
            <Field label="Type">
              <Select name="kind" value={kind} onValueChange={(v) => setKind(v as "percent" | "amount")}>
                <option value="percent">Percent off</option>
                <option value="amount">Peso amount off</option>
              </Select>
            </Field>
            <Field label={kind === "percent" ? "Percent (1 to 100)" : "Amount off (₱)"}><input name="value" required inputMode="decimal" data-kind="decimal" className={inputClass} placeholder={kind === "percent" ? "10" : "50"} /></Field>
            <Field label="Minimum spend (₱)" hint="0 = none"><input name="minSpend" inputMode="decimal" data-kind="decimal" defaultValue="0" className={inputClass} /></Field>
            <Field label="Max uses" hint="0 = unlimited"><input name="maxUses" data-kind="digits" inputMode="numeric" defaultValue="0" className={inputClass} /></Field>
            <Field label="Last day (optional)"><input name="expires" type="date" className={inputClass} /></Field>
            <div className="sm:col-span-2 lg:col-span-3 space-y-3"><FormMessage state={state} /><SubmitButton>Create voucher</SubmitButton></div>
          </form>
        </Panel>
      )}
      <Panel title="Your vouchers">
        {rows.length === 0 ? <EmptyState title="No vouchers yet" body="Create one above, then tell your cashiers the code." /> : (
          <ul className="divide-y divide-line">
            {rows.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[16px] font-semibold tracking-wide">{v.code}</p>
                  <p className="text-[13px] text-muted">
                    {v.kind === "percent" ? `${v.value}% off` : `${peso(v.value)} off`}
                    {v.minSpend > 0 && ` · min ${peso(v.minSpend)}`} · used {v.uses}{v.maxUses > 0 ? ` of ${v.maxUses}` : ""}
                    {v.expiresAt && ` · until ${day(v.expiresAt)}`}
                  </p>
                </div>
                <StatusBadge status={v.expired || !v.active || (v.maxUses > 0 && v.uses >= v.maxUses) ? "neutral" : "success"}>
                  {v.expired ? "Expired" : !v.active ? "Off" : v.maxUses > 0 && v.uses >= v.maxUses ? "Used up" : "Active"}
                </StatusBadge>
                {canEdit && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="soft" disabled={pending} onClick={() => start(async () => { await setVoucherActive(v.id, !v.active); router.refresh(); })}>{v.active ? "Turn off" : "Turn on"}</Button>
                    <Button size="sm" variant="ghost" disabled={pending} onClick={() => { if (window.confirm(`Delete ${v.code}?`)) start(async () => { await deleteVoucher(v.id); router.refresh(); }); }}>Delete</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
