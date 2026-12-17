import { Plus } from "lucide-react";
import type { MenuItem } from "@/types/pos";
import { peso } from "@/lib/money";

/**
 * One thing on the menu. Phones: a row with the picture on the right, like a food app. Wider screens: a picture card.
 * The whole tile is the tap target. States: default · in-cart (count) · low stock · sold out.
 */
export function MenuTile({
  item,
  inCart = 0,
  onSelect,
}: {
  item: MenuItem;
  inCart?: number;
  onSelect: (item: MenuItem) => void;
}) {
  const soldOut = !item.available;
  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => onSelect(item)}
      aria-label={`${item.name}, ${peso(item.price)}${soldOut ? ", sold out" : ""}${inCart ? `, ${inCart} in order` : ""}`}
      className={`group relative flex min-w-0 gap-3 rounded-3xl border bg-paper p-3 text-left transition duration-150 disabled:cursor-not-allowed sm:flex-col-reverse sm:gap-2.5 sm:p-2.5 ${
        inCart ? "border-pandan-600 ring-2 ring-pandan-600/20" : "border-line hover:border-ink/15"
      }`}
    >
      <span className="flex min-w-0 flex-1 flex-col py-1 sm:py-0 sm:pl-1">
        <span className={`line-clamp-2 text-[16px] font-semibold leading-snug sm:text-[14px] ${soldOut ? "text-subtle" : "text-ink"}`}>{item.name}</span>
        <span className="tnum mt-1 text-[15px] font-semibold text-pandan-600 sm:text-[13px]">{peso(item.price, { decimals: false })}</span>
        {soldOut ? (
          <span className="mt-auto text-[12px] font-semibold text-subtle">Sold out</span>
        ) : (
          item.stockLow && <span className="mt-auto text-[12px] font-semibold text-warning">Running low</span>
        )}
      </span>
      <span className={`bone relative size-[104px] shrink-0 overflow-hidden rounded-2xl sm:aspect-square sm:size-auto sm:w-full ${soldOut ? "grayscale" : ""}`} aria-hidden>
        <span className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 55%, ${item.swatch} 0 30%, var(--color-mist) 31%)` }} />
        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
        )}
        {!soldOut && (
          <span
            key={inCart}
            className={`tnum absolute bottom-1.5 right-1.5 inline-flex size-9 items-center justify-center rounded-full text-[14px] font-bold shadow-[0_6px_16px_-6px_rgba(0,0,0,0.6)] ${
              inCart ? "animate-[pop_260ms_ease-out] bg-pandan-600 text-white" : "bg-paper text-pandan-600"
            }`}
          >
            {inCart || <Plus className="size-5" strokeWidth={2.75} />}
          </span>
        )}
      </span>
    </button>
  );
}
