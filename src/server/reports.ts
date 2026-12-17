import { db, oid, type ShiftDoc, type ShiftSummary } from "./models";
import { drawerExpected, netMoves, summarizeShift } from "./register";
import type { Range } from "../lib/report-range";

export type Sales = { orders: number; sales: number };
export type Report = {
  totals: { orders: number; sales: number; subtotal: number; discounts: number; average: number };
  byMethod: ({ method: "cash" | "gcash" | "maya" } & Sales)[];
  byType: ({ type: "dine-in" | "takeout" | "delivery" } & Sales)[];
  byDay: ({ day: string } & Sales & { cash: number; gcash: number; maya: number; discounts: number })[];
  byHour: ({ hour: number } & Sales)[];
  top: { name: string; qty: number; sales: number }[];
  discounts: { kind: "sc" | "pwd" | "promo10" | "voucher"; orders: number; amount: number }[];
  byCashier: ({ name: string } & Sales)[];
};

const TZ = "Asia/Manila";

/** Everything the reports page shows, from the paid orders in the range, in ONE query. */
export async function getReport(businessId: string, range: Range): Promise<Report> {
  const { Order } = await db();
  const [r] = await Order.aggregate<Record<string, any[]>>([
    { $match: { businessId: oid(businessId), status: "paid", createdAt: { $gte: range.from, $lt: range.to } } },
    {
      $facet: {
        totals: [{ $group: { _id: null, orders: { $sum: 1 }, sales: { $sum: "$total" }, subtotal: { $sum: "$subtotal" }, discounts: { $sum: "$discount.amount" } } }],
        byMethod: [{ $group: { _id: "$payment.method", orders: { $sum: 1 }, sales: { $sum: "$total" } } }],
        byType: [{ $group: { _id: "$orderType", orders: { $sum: 1 }, sales: { $sum: "$total" } } }],
        byDay: [
          {
            $group: {
              _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } },
              orders: { $sum: 1},
              sales: { $sum: "$total" },
              discounts: { $sum: "$discount.amount" },
              cash: { $sum: { $cond: [{ $eq: ["$payment.method", "cash"] }, "$total", 0] } },
              gcash: { $sum: { $cond: [{ $eq: ["$payment.method", "gcash"] }, "$total", 0] } },
              maya: { $sum: { $cond: [{ $eq: ["$payment.method", "maya"] }, "$total", 0] } },
            },
          },
        ],
        byHour: [{ $group: { _id: { $hour: { date: "$createdAt", timezone: TZ } }, orders: { $sum: 1 }, sales: { $sum: "$total" } } }],
        top: [
          { $unwind: "$lines" },
          { $group: { _id: "$lines.itemId", name: { $last: "$lines.name" }, qty: { $sum: "$lines.qty" }, sales: { $sum: "$lines.total" } } },
          { $sort: { sales: -1 } },
          { $limit: 10 },
        ],
        discounts: [
          { $match: { "discount.kind": { $ne: "none" } } },
          { $group: { _id: "$discount.kind", orders: { $sum: 1 }, amount: { $sum: "$discount.amount" } } },
        ],
        byCashier: [{ $group: { _id: "$cashier.name", orders: { $sum: 1 }, sales: { $sum: "$total" } } }, { $sort: { sales: -1 } }],
      },
    },
  ]);

  const t = r.totals[0] ?? { orders: 0, sales: 0, subtotal: 0, discounts: 0 };
  const dayMap = new Map(r.byDay.map((d) => [d._id as string, d]));
  return {
    totals: { orders: t.orders, sales: t.sales, subtotal: t.subtotal, discounts: t.discounts, average: t.orders ? Math.round(t.sales / t.orders) : 0 },
    byMethod: r.byMethod.map((m) => ({ method: m._id, orders: m.orders, sales: m.sales })),
    byType: r.byType.map((m) => ({ type: m._id, orders: m.orders, sales: m.sales })),
    // Fill in days with no sales so the chart and the table have no gaps.
    byDay: range.days.map((day) => {
      const d = dayMap.get(day);
      return { day, orders: d?.orders ?? 0, sales: d?.sales ?? 0, cash: d?.cash ?? 0, gcash: d?.gcash ?? 0, maya: d?.maya ?? 0, discounts: d?.discounts ?? 0 };
    }),
    byHour: r.byHour.map((h) => ({ hour: h._id, orders: h.orders, sales: h.sales })),
    top: r.top.map((i) => ({ name: i.name, qty: i.qty, sales: i.sales })),
    discounts: r.discounts.map((d) => ({ kind: d._id, orders: d.orders, amount: d.amount })),
    byCashier: r.byCashier.map((c) => ({ name: c._id || "—", orders: c.orders, sales: c.sales })),
  };
}

export type ShiftRow = {
  id: string;
  register: string;
  status: "open" | "closed";
  openedAt: string;
  closedAt: string | null;
  openedBy: string;
  closedBy: string;
  openingCash: number;
  moved: number;
  summary: ShiftSummary;
  expected: number;
  counted: number | null;
  variance: number | null;
};

/** Shifts that opened or closed in the range: still-open ones show live totals (an "X reading"), closed ones the frozen Z reading. */
export async function getShifts(businessId: string, range: Range): Promise<ShiftRow[]> {
  const { Shift, Register } = await db();
  const bid = oid(businessId);
  const [shifts, regs] = await Promise.all([
    Shift.find({ businessId: bid, $or: [{ status: "open" }, { closedAt: { $gte: range.from, $lt: range.to } }] })
      .sort({ openedAt: -1 })
      .limit(100)
      .lean<ShiftDoc[]>(),
    Register.find({ businessId: bid }).select("name").lean<{ _id: unknown; name: string }[]>(),
  ]);
  const names = new Map(regs.map((r) => [String(r._id), r.name]));
  const zero: ShiftSummary = { orders: 0, sales: 0, cashSales: 0, gcashSales: 0, mayaSales: 0, discounts: 0 };
  return Promise.all(
    shifts.map(async (s) => {
      const summary = s.status === "open" ? await summarizeShift(businessId, String(s._id)) : (s.summary ?? zero);
      const expected = s.status === "open" ? drawerExpected(s, summary.cashSales) : (s.expectedCash ?? drawerExpected(s, summary.cashSales));
      const counted = s.status === "closed" ? (s.countedCash ?? null) : null;
      return {
        id: String(s._id),
        register: names.get(String(s.registerId)) ?? "Register",
        status: s.status,
        openedAt: s.openedAt.toISOString(),
        closedAt: s.closedAt ? s.closedAt.toISOString() : null,
        openedBy: s.openedBy?.name ?? "",
        closedBy: s.closedBy?.name ?? "",
        openingCash: s.openingCash,
        moved: netMoves(s),
        summary,
        expected,
        counted,
        variance: counted === null ? null : counted - expected,
      };
    }),
  );
}
