import { Plus } from "lucide-react";
import type { MenuItem } from "@/types/pos";
import { peso } from "@/lib/money";

/**
 * Menu grid tile. Whole tile is the tap target (min 120px tall).
 * States: default · in-cart (count badge) · low stock · sold out (disabled).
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
      className={`group relative flex min-h-[132px] flex-col rounded-2xl border bg-paper p-2.5 text-left transition duration-150 active:scale-[0.97] disabled:cursor-not-allowed ${
        inCart ? "border-pandan-600 ring-2 ring-pandan-600/15" : "border-line hover:border-ink/15 hover:shadow-[0_12px_30px_-18px_rgba(14,17,22,0.35)]"
      }`}
    >
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl ${soldOut ? "grayscale" : ""}`}
        style={{ background: `radial-gradient(circle at 50% 62%, ${item.swatch} 0 33%, #f5f7f6 34%)` }}
        aria-hidden
      >
        {item.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.imageUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
        )}
        {inCart > 0 && (
          <span className="tnum absolute right-1.5 top-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-pandan-600 px-1.5 text-[12px] font-bold text-white">
            {inCart}
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-x-1.5 bottom-1.5 rounded-full bg-black/70 py-1 text-center text-[11px] font-semibold text-white">
            Sold out
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-1 flex-col px-0.5">
        <p className={`line-clamp-2 text-[14px] font-semibold leading-tight ${soldOut ? "text-subtle" : "text-ink"}`}>{item.name}</p>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="tnum text-[13px] text-muted">{peso(item.price, { decimals: false })}</span>
          {item.stockLow && !soldOut ? (
            <span className="text-[11px] font-semibold text-[#8a5a0f]">Low</span>
          ) : (
            !soldOut && (
              <Plus className="size-4 text-subtle transition group-hover:text-pandan-600" aria-hidden />
            )
          )}
        </div>
      </div>
    </button>
  );
}
