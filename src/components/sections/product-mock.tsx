// Pure HTML/CSS product preview: tablet cashier screen + owner phone.
// aria-hidden because it's decorative; the real content is in the copy.
import { Search } from "lucide-react";
import { ItemArt } from "./item-art";

const items = [
  { n: "Spanish Latte", k: "latte" as const, p: 160, c: "#c9a27a" },
  { n: "Americano", k: "mug" as const, p: 120, c: "#5a3b26" },
  { n: "Matcha Latte", k: "latte" as const, p: 170, c: "#9cc47a" },
  { n: "Ube Pandesal", k: "bun" as const, p: 65, c: "#8b6bd6" },
  { n: "Iced Mocha", k: "glass" as const, p: 165, c: "#7a4a2e" },
  { n: "Cold Brew", k: "glass" as const, p: 150, c: "#3d2a1d" },
  { n: "Ensaymada", k: "swirl" as const, p: 85, c: "#f0c27a" },
  { n: "Calamansi Soda", k: "glass" as const, p: 110, c: "#d8f36a" },
  { n: "Croissant", k: "croissant" as const, p: 95, c: "#e0a458" },
];

export function ProductMock() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[640px] select-none">
      {/* Tablet */}
      <div className="rounded-[26px] border border-white/10 bg-night-3 p-2.5 shadow-[0_40px_80px_-30px_rgba(14,17,22,0.45)]">
        <div className="grid grid-cols-1 overflow-hidden rounded-[18px] bg-paper sm:grid-cols-[1fr_38%]">
          <div className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              <div className="flex h-6 w-28 items-center gap-1.5 rounded-full bg-mist px-2 text-[8px] text-muted sm:w-40 sm:text-[10px]">
                <Search className="size-2.5" /> Search items
              </div>
              <div className="flex gap-1.5">
                {["All", "Coffee", "Bakery"].map((t, i) => (
                  <span
                    key={t}
                    className={`rounded-full px-2 py-1 text-[8px] font-semibold sm:text-[10px] ${
                      i === 0 ? "bg-ink text-on-ink" : "bg-mist text-muted"
                    }`}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:gap-2">
              {items.map((it, i) => (
                <div
                  key={it.n}
                  className={`rounded-xl border p-1.5 sm:p-2 ${
                    i === 0 ? "border-pandan-600 ring-2 ring-pandan-50" : "border-line"
                  }`}
                >
                  <ItemArt kind={it.k} color={it.c} />
                  <p className="mt-1 truncate text-[7px] font-semibold sm:text-[9px]">{it.n}</p>
                  <p className="tnum text-[7px] text-muted sm:text-[9px]">₱{it.p}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="hidden flex-col border-l border-line bg-mist/60 p-3 sm:flex sm:p-4">
            <p className="text-[9px] font-semibold sm:text-[11px]">Order #0142 · Dine-in</p>
            <p className="text-[7px] text-muted sm:text-[9px]">Table 4 · Ate Joy</p>
            <div className="mt-3 space-y-2 text-[7px] sm:text-[9px]">
              {[
                ["1× Spanish Latte", "160", "Oat milk · Less sweet"],
                ["2× Ube Pandesal", "130", ""],
                ["1× Cold Brew", "150", "Large"],
              ].map(([a, b, c]) => (
                <div key={a}>
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="truncate">{a}</span>
                    <span className="tnum">{b}.00</span>
                  </div>
                  {c && <p className="text-muted">{c}</p>}
                </div>
              ))}
            </div>
            <div className="mt-auto space-y-1 border-t border-dashed border-subtle/60 pt-2 text-[7px] sm:text-[9px]">
              <div className="flex justify-between text-muted">
                <span>SC/PWD</span>
                <span className="tnum">—</span>
              </div>
              <div className="flex justify-between text-[9px] font-semibold sm:text-[12px]">
                <span>Total</span>
                <span className="tnum">₱440.00</span>
              </div>
              <div className="mt-2 rounded-full bg-pandan-600 py-1.5 text-center text-[8px] font-semibold text-white sm:text-[10px]">
                Charge ₱440.00
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Phone */}
      <div className="absolute -bottom-10 -right-2 w-[34%] min-w-[128px] max-w-[200px] rounded-[26px] border border-white/10 bg-night-3 p-1.5 shadow-[0_30px_60px_-20px_rgba(14,17,22,0.5)] sm:-right-8">
        <div className="bg-gabi overflow-hidden rounded-[20px] p-3 text-white">
          <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-white/20" />
          <p className="text-[8px] text-white/50 sm:text-[9px]">Main branch · Today</p>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="live-dot !size-1.5" />
            <span className="text-[8px] text-mint sm:text-[9px]">Live</span>
          </div>
          <p className="tnum mt-2 font-display text-[18px] font-semibold tracking-[-0.03em] sm:text-[22px]">₱18,420</p>
          <p className="text-[8px] text-mint sm:text-[9px]">+12.4% vs last Mon</p>
          <svg viewBox="0 0 120 40" className="mt-2 h-8 w-full" preserveAspectRatio="none">
            <path d="M0 34 L15 30 L30 32 L45 22 L60 25 L75 15 L90 18 L105 8 L120 10" fill="none" stroke="#5ee6c3" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </svg>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {[
              ["Orders", "38"],
              ["Cash", "₱9.2k"],
              ["Voids", "0"],
              ["Low stock", "2"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-lg bg-white/[0.06] p-1.5">
                <p className="text-[7px] text-white/50">{k}</p>
                <p className="tnum text-[10px] font-semibold">{v}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
