# 05 — Sinop App Design System

_v1 · 2026-12-15 · Live reference: `/design` · Demos: `/demo/cashier`, `/demo/inventory`, `/demo/reports`, `/demo/owner`_

## Principles
1. **Calm on a busy counter.** White/mist surfaces, one primary color (pandan), color only when it means something.
2. **Tablet-first, thumb-friendly.** Min 44px targets; 56px primary actions; 64px Charge/Confirm; 72px keypad keys.
3. **Pesos are sacred.** Integer centavos in code (`src/lib/money.ts`), `tnum` tabular figures everywhere money shows, `₱1,250.00` format.
4. **State = icon + words.** Status colors (success/warning/danger/info) never stand alone.
5. **Talk like Ate.** Taglish microcopy from `brand/README.md` §5 ("Wala pang order.", "Sukli", "Sakto ang kaha").
6. **Offline is a state, not an error.** Show it calmly (amber pill + queued count), never block selling.

## Tokens
Single source: [`src/styles/sinop.css`](../src/styles/sinop.css) (Tailwind v4 `@theme`), mirrored in [`brand/tokens.css`](../brand/tokens.css).

| Group | Tokens |
|---|---|
| Neutrals | `ink` `ink-2` `muted` `subtle` `line` `mist` `paper` |
| Brand | `pandan-50/100/300/500/600/700/900` `mint` `calamansi` `sinag` `ube` |
| Status | `warning` `danger` (+ `pandan-600` success, `#3B6FE0` info) |
| Dark (owner app) | `night` `night-2` `night-3`, utility `bg-gabi` |
| Chart series (fixed order) | `series-1` Cash `#14A383` · `series-2` GCash `#6E5AE6` · `series-3` Maya `#E0682F`; dark: `#1FAE8C` `#8B7BEE` `#E0682F` |
| Touch | `touch` 44 · `touch-lg` 56 · `touch-xl` 72 |
| Fonts | `font-display` Instrument Sans · `font-serif` Instrument Serif · `font-sans` Inter · `font-mono` JetBrains Mono |
| Utilities | `tnum`, `label`, `no-scrollbar`, `bg-umaga`, `bg-gabi`, `hairline-grid`, `.live-dot` |

Chart palette was run through the dataviz validator (lightness band, chroma, CVD separation, contrast): **all pass** in light (on `#fff`) and dark (on `#11161D`). Don't add a 4th series color. Fold extras into "Other" or facet.

## Components (`src/components/app/`)

| File | Exports | Notes |
|---|---|---|
| `ui/button.tsx` | `Button`, `IconButton`, `buttonClass` | variants primary/ink/ghost/soft/danger/quiet · sizes sm 36 (desktop only) / md 44 / lg 56 / xl 64 |
| `ui/controls.tsx` | `Chip`, `ChoicePill`, `Segmented`, `QtyStepper` | ARIA radio/checkbox roles built in |
| `ui/feedback.tsx` | `StatusBadge`, `Banner`, `OfflinePill`, `LivePill`, `EmptyState` | status always icon + text |
| `ui/numpad.tsx` | `NumPad` | whole-peso entry → centavos |
| `ui/sheet.tsx` | `Sheet` | bottom sheet <640px, centered dialog ≥640; Esc/backdrop close; focus in/restore |
| `ui/stat-card.tsx` | `StatCard` | light/dark; delta with arrow; `invert` when down = good |
| `charts.tsx` | `AreaChart`, `BarList`, `StackedBar` | 2px lines, 10% area wash, hairline grid, 4px bar ends, 2px gaps, hover tooltips, legend only for ≥2 series |
| `pos/menu-tile.tsx` | `MenuTile` | default / in-order badge / low / sold out |
| `pos/modifier-sheet.tsx` | `ModifierSheet` | single/multi groups, required, max, live price |
| `pos/cart-panel.tsx` | `CartPanel` | order type, lines, SC/PWD/promo, totals, Charge |
| `pos/checkout-sheet.tsx` | `CheckoutSheet` | cash (quick tenders + keypad + sukli) or GCash/Maya ref → receipt |
| `pos/receipt.tsx` | `ReceiptPreview` | 58mm layout, non-accredited disclaimer, SC/PWD ID line |
| `pos/cashier-screen.tsx` | `CashierScreen` | full register: grid + cart panel (≥1024) or sticky order bar + sheet (<1024) |
| `app-shell.tsx` | `AppShell` | 88px icon rail ≥1024, bottom tab bar below |
| `inventory-screen.tsx` | `InventoryScreen` | table in its own scroll container ≥768, cards below |
| `reports-screen.tsx` | `ReportsScreen` | KPIs, sales by hour, top items, payment mix, shift close |
| `owner-screen.tsx` | `OwnerScreen` | dark PWA; framed phone on ≥640 for demos |
| `design-system.tsx` | `DesignSystem` | the `/design` reference page |

Types: `src/types/pos.ts`. Sample data: `src/lib/demo-data.ts` (fictional café; KPIs, hourly and payment mix all sum to ₱17,420).

## Layout rules
- **Register ≥1024:** `[menu 1fr | cart 380–420px]`, full viewport height, each column scrolls on its own.
- **Register <1024:** menu full width, sticky ink "View order · n · ₱total" bar above the tab bar, cart opens as a sheet.
- **Menu grid:** 2 cols (phone) → 3 (sm) → 4 (md) → 3 (lg, cart open) → 4 (xl) → 5 (2xl).
- **Back office:** `AppShell`, content `p-4 sm:p-6`, KPI row `grid-cols-2 lg:grid-cols-4`, wide tables scroll inside their card.
- **Owner app:** single column, `bg-gabi`, floating pill tab bar, 28px-radius cards.

## Not built yet (on purpose)
Real data wiring, auth/PIN login, split tender, hold/park orders, refunds/voids flow, KDS, table map, printer pairing UI. These come in the 90-day roadmap (`docs/02-master-plan.md` §6) on top of these components.
