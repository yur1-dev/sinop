import { getUser, ownerLocked } from "@/server/session";
import { db, oid } from "@/server/models";
import { limitsFor } from "@/server/plans";
import { resolveRange, manilaYmd } from "@/lib/report-range";
import { receiptNo } from "@/server/pricing";

export const dynamic = "force-dynamic";

/** A spreadsheet must never run a cell as a formula, so risky first characters get a leading quote. */
function cell(v: unknown): string {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const pesos = (c: number) => (c / 100).toFixed(2);

export async function GET(req: Request) {
  const u = await getUser();
  if (u && (await ownerLocked(u))) return new Response("Enter your owner PIN first.", { status: 403 });
  if (!u) return new Response("Please log in.", { status: 401, headers: { "Cache-Control": "no-store" } });

  const url = new URL(req.url);
  const range = resolveRange(url.searchParams.get("range") ?? undefined, url.searchParams.get("from") ?? undefined, url.searchParams.get("to") ?? undefined, limitsFor(u.business.plan).reportDays);
  const { Order } = await db();
  const orders = await Order.find({ businessId: oid(u.businessId), status: "paid", createdAt: { $gte: range.from, $lt: range.to } })
    .sort({ seq: 1 })
    .limit(20000)
    .lean<{ seq: number; createdAt: Date; orderType: string; table: string; lines: { qty: number; name: string }[]; subtotal: number; discount: { kind: string; amount: number; idNo: string }; total: number; payment: { method: string; ref: string }; cashier: { name: string } }[]>();

  const head = ["Receipt", "Date", "Time", "Type", "Table", "Items", "Subtotal", "Discount type", "Discount", "Discount ID", "Total", "Payment", "Reference", "Cashier"];
  const rows = orders.map((o) => {
    const mnl = manilaYmd(o.createdAt);
    const time = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit", hour12: false }).format(o.createdAt);
    return [
      receiptNo(o.seq), mnl, time, o.orderType, o.table, o.lines.map((l) => `${l.qty} ${l.name}`).join("; "),
      pesos(o.subtotal), o.discount.kind === "none" ? "" : o.discount.kind, pesos(o.discount.amount), o.discount.idNo, pesos(o.total), o.payment.method, o.payment.ref, o.cashier.name,
    ].map(cell).join(",");
  });
  const body = "﻿" + [head.join(","), ...rows].join("\r\n") + "\r\n";
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sinop-sales-${range.fromYmd}-to-${range.toYmd}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
