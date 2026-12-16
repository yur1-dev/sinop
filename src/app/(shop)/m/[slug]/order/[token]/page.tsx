import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import type { OnlineStatus } from "@/server/models";
import { getPublicShop, getTracking } from "@/server/online";
import { STATUS_LABEL } from "@/server/online-rules";
import { peso } from "@/lib/money";
import { AutoRefresh } from "@/components/shop/auto-refresh";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

const timeText = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export default async function TrackPage({ params }: { params: Promise<{ slug: string; token: string }> }) {
  const { slug, token } = await params;
  const shop = await getPublicShop(slug);
  if (!shop) notFound();
  const o = await getTracking(shop.id, token);
  if (!o) notFound();

  const steps: OnlineStatus[] = o.fulfilment === "delivery" ? ["new", "accepted", "ready", "out_for_delivery", "completed"] : ["new", "accepted", "ready", "completed"];
  const cancelled = o.status === "cancelled";
  const at = steps.indexOf(o.status);
  const done = o.status === "completed" || cancelled;
  const label = (s: OnlineStatus) => (s === "ready" && o.fulfilment === "pickup" ? "Ready for pickup" : STATUS_LABEL[s]);

  return (
    <main className="mx-auto min-h-dvh max-w-lg px-4 py-8 sm:px-6">
      {!done && <AutoRefresh seconds={15} />}
      <Link href={`/m/${shop.slug}`} className="inline-flex min-h-11 items-center text-[14px] font-semibold text-pandan-700">
        ← {shop.name}
      </Link>
      <div className="mt-2 rounded-2xl border border-line bg-paper p-5 sm:p-6">
        <p className="text-[13px] font-medium text-muted">Order #{o.number}</p>
        <h1 className="mt-1 font-display text-[26px] font-semibold tracking-[-0.03em]">{cancelled ? "Order cancelled" : o.status === "completed" ? `Thank you, ${o.firstName}!` : `Hi ${o.firstName}, ${STATUS_LABEL[o.status].toLowerCase()}`}</h1>
        {cancelled && <p className="mt-2 text-[15px] text-muted">{o.cancelReason || "The shop couldn't take this order."} Please call the shop if you have questions{shop.phone ? ` at ${shop.phone}` : ""}.</p>}

        {!cancelled && (
          <ol className="mt-6 space-y-4" aria-label="Order progress">
            {steps.map((s, i) => {
              const reached = i <= at;
              return (
                <li key={s} className="flex items-center gap-3">
                  <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${reached ? "bg-pandan-600 text-white" : "bg-mist text-subtle"}`}>
                    {reached ? <Check className="size-4" aria-hidden /> : i + 1}
                  </span>
                  <span className={`text-[15px] ${i === at ? "font-semibold" : reached ? "" : "text-subtle"}`}>{label(s)}</span>
                  {o.history.find((h) => h.status === s) && <span className="ml-auto text-[12px] text-muted">{timeText(o.history.find((h) => h.status === s)!.at)}</span>}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-paper p-5 sm:p-6">
        <h2 className="font-display text-[16px] font-semibold">Your order</h2>
        <ul className="mt-3 divide-y divide-line text-[15px]">
          {o.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3 py-2.5">
              <span className="min-w-0">
                {l.qty} × {l.name}
                {l.choices.length > 0 && <span className="block text-[13px] text-muted">{l.choices.join(", ")}</span>}
              </span>
              <span className="tnum shrink-0">{peso(l.total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[15px]">
          {o.fee > 0 && (
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tnum">{peso(o.subtotal)}</dd></div>
          )}
          {o.fee > 0 && (
            <div className="flex justify-between"><dt className="text-muted">Delivery fee</dt><dd className="tnum">{peso(o.fee)}</dd></div>
          )}
          <div className="flex justify-between text-[17px] font-semibold"><dt>Total</dt><dd className="tnum">{peso(o.total)}</dd></div>
        </dl>
        <p className="mt-3 text-[13px] text-muted">
          {o.fulfilment === "delivery" ? "Delivery" : "Pickup"} · pay by {o.payMethod === "cash" ? "cash" : o.payMethod === "gcash" ? "GCash" : "Maya"} when you {o.fulfilment === "delivery" ? "receive it" : "pick it up"}.
        </p>
      </div>
      <p className="mt-6 text-center text-[12px] text-subtle">Keep this page. It updates by itself. Powered by Sinop</p>
    </main>
  );
}
