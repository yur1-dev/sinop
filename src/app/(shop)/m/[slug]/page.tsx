/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Bike, MapPin, Phone, ShoppingBag } from "lucide-react";
import { getMenu } from "@/server/menu";
import { getPublicShop } from "@/server/online";
import { peso } from "@/lib/money";
import { ShopMenu } from "@/components/shop/shop-menu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const shop = await getPublicShop((await params).slug);
  if (!shop) return { title: "Not found", robots: { index: false } };
  return { title: `${shop.name} · Menu`, description: shop.tagline || `See the menu of ${shop.name}.`, ...(shop.logoUrl ? { icons: { icon: shop.logoUrl } } : {}) };
}

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const shop = await getPublicShop((await params).slug);
  if (!shop) notFound();
  const menu = await getMenu(shop.id);
  const s = shop.settings;
  const open = shop.canOrder && s.accepting;
  const color = shop.color;
  // The shop's colour takes over every accent on this page.
  const theme = {
    "--color-pandan-600": color,
    "--color-pandan-700": `color-mix(in srgb, ${color} 45%, white)`,
    "--color-pandan-50": `color-mix(in srgb, ${color} 24%, transparent)`,
  } as React.CSSProperties;

  return (
    <main className="mx-auto min-h-dvh max-w-3xl pb-32" style={theme}>
      <header>
        <div className="relative h-44 overflow-hidden sm:h-56 sm:rounded-b-[32px]" style={{ background: `radial-gradient(120% 140% at 85% 0%, color-mix(in srgb, ${color} 65%, white), ${color} 45%, color-mix(in srgb, ${color} 55%, black))` }}>
          {shop.coverUrl && <img src={shop.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />}
        </div>
        <div className="relative z-10 -mt-10 mx-3 rounded-[28px] border border-line bg-paper p-5 shadow-[0_24px_50px_-30px_rgba(14,17,22,0.45)] sm:mx-6">
          <div className="flex items-center gap-4">
            <span className="relative -mt-12 inline-flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-3xl border-4 border-paper bg-pandan-600 font-display text-[32px] font-semibold text-white shadow-lg">
              {shop.logoUrl ? <img src={shop.logoUrl} alt={`${shop.name} logo`} className="size-full bg-white object-contain" /> : shop.name.slice(0, 1).toUpperCase()}
            </span>
            {shop.canOrder && (
              <span className={`ml-auto inline-flex rounded-full px-3 py-1.5 text-[13px] font-semibold ${open ? "bg-pandan-50 text-pandan-700" : "bg-warning/15 text-warning"}`}>{open ? "Open for orders" : "Not taking orders"}</span>
            )}
          </div>
          <h1 className="mt-3 break-words font-display text-[30px] font-semibold leading-tight tracking-[-0.03em]">{shop.name}</h1>
          {shop.tagline && <p className="mt-1 text-[15px] text-muted">{shop.tagline}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-[13px] font-medium">
            {shop.phone && (
              <a href={`tel:${shop.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-pandan-50 px-4 text-pandan-700">
                <Phone className="size-4 shrink-0" aria-hidden /> {shop.phone}
              </a>
            )}
            {shop.address && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-mist px-4 py-2">
                <MapPin className="size-4 shrink-0" aria-hidden /> {shop.address}
              </span>
            )}
            {open && s.pickup && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-mist px-4">
                <ShoppingBag className="size-4" aria-hidden /> Pickup
              </span>
            )}
            {open && s.delivery && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-mist px-4">
                <Bike className="size-4" aria-hidden /> Delivery {s.deliveryFee ? peso(s.deliveryFee, { decimals: false }) : "free"}
              </span>
            )}
          </div>
          {!shop.canOrder && <p className="mt-3 text-[13px] text-muted">To order, visit or call us.</p>}
          {s.note && <p className="mt-3 rounded-2xl bg-mist px-4 py-3 text-[14px]">{s.note}</p>}
        </div>
      </header>
      <div className="mt-4">
        <ShopMenu shop={{ slug: shop.slug, name: shop.name, canOrder: shop.canOrder, accepting: s.accepting, pickup: s.pickup, delivery: s.delivery, deliveryFee: s.deliveryFee, minOrder: s.minOrder }} menu={menu} />
      </div>
      <footer className="px-4 pt-6 text-center text-[12px] text-subtle sm:px-6">Powered by Sinop</footer>
    </main>
  );
}
