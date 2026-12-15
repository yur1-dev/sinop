import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Phone } from "lucide-react";
import { getMenu } from "@/server/menu";
import { getPublicShop } from "@/server/online";
import { ShopMenu } from "@/components/shop/shop-menu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await getPublicShop((await params).slug);
  if (!shop) return { title: "Not found", robots: { index: false } };
  return { title: `${shop.name} · Menu`, description: `See the menu of ${shop.name}.` };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await getPublicShop((await params).slug);
  if (!shop) notFound();
  const menu = await getMenu(shop.id);
  const s = shop.settings;
  const open = shop.canOrder && s.accepting;

  return (
    <main className="mx-auto min-h-dvh max-w-3xl pb-32">
      <header className="px-4 pb-4 pt-8 sm:px-6">
        <h1 className="font-display text-[32px] font-semibold leading-tight tracking-[-0.03em]">{shop.name}</h1>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-muted">
          {shop.address && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden /> {shop.address}
            </span>
          )}
          {shop.phone && (
            <a href={`tel:${shop.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-pandan-700 sm:min-h-0">
              <Phone className="size-4 shrink-0" aria-hidden /> {shop.phone}
            </a>
          )}
        </div>
        {shop.canOrder ? (
          <p className={`mt-4 inline-flex rounded-full px-3 py-1.5 text-[13px] font-semibold ${open ? "bg-pandan-50 text-pandan-700" : "bg-[#FFF3D6] text-[#7a4b00]"}`}>
            {open ? [s.pickup && "Pickup", s.delivery && "Delivery"].filter(Boolean).join(" & ") + " available" : "Not taking orders right now"}
          </p>
        ) : (
          <p className="mt-4 text-[13px] text-muted">View our menu below. To order, visit or call us.</p>
        )}
        {s.note && <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-[14px]">{s.note}</p>}
      </header>
      <ShopMenu shop={{ slug: shop.slug, name: shop.name, canOrder: shop.canOrder, accepting: s.accepting, pickup: s.pickup, delivery: s.delivery, deliveryFee: s.deliveryFee, minOrder: s.minOrder }} menu={menu} />
      <footer className="px-4 pt-10 text-center text-[12px] text-subtle sm:px-6">Powered by Sinop</footer>
    </main>
  );
}
