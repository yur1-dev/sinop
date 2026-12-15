# 08 — What each plan promises vs what's built

_v1 · 2026-12-15 · Source of truth for "what do we sell" until the app is live. Prices: Starter free · Growth ₱799/mo (₱249/wk) · Pro ₱1,499/mo · Presence ₱1,499/mo · Bundle ₱1,999 (Founding ₱999)._

**Status legend**
- ✅ **Works** — runs today in the 3rd Space code (`src/app/(legacy)`), single-café. Needs porting to multi-tenant Sinop, not rebuilding.
- 🟡 **Partial** — some pieces exist.
- 🎨 **Demo only** — the screen exists in `/demo/*` with fake data, no backend.
- ❌ **Not built**.

---

## 1. Promised on the pricing page today

### Starter — free
| Feature | Status | Notes |
|---|---|---|
| 1 register, 2 staff | ❌ | No register/staff limits or plan gating exist yet. |
| Up to 50 items | ❌ | Same: needs plan limits. |
| Cash + GCash/Maya QR payments | 🟡 | Cash + GCash (ref no. + screenshot) ✅. Maya not wired. |
| Thermal receipts & kitchen tickets | 🟡 | Receipt printing ✅ (`escpos.ts`). Kitchen ticket ❌, but small job. |
| Offline selling | ❌ | **Biggest gap.** Nothing offline exists. Hardest engineering item. |
| Today + 7-day reports | 🟡 | Dashboard + daily close ✅ in admin; date limit not enforced. |

### Growth — ₱799/mo
| Feature | Status | Notes |
|---|---|---|
| 2 registers, 10 staff | ❌ | Plan gating. |
| Unlimited items & full history | ✅ | Default behavior. |
| Inventory with recipe costing | 🟡 | Per-item `cost` field ✅. Stock items, recipes, auto-deduct ❌. 🎨 demo screen exists. |
| Shift cash control + audit log | 🟡 | Shift open/close, expected vs actual ✅ (252 refs in admin). Audit log ❌. |
| Owner mobile view | 🎨 | `/demo/owner` only. |
| Online ordering link + QR | ✅ | **Strongest built asset.** See §3. |
| Messenger support, same day | — | Service, not code. |

### Pro — ₱1,499/mo
| Feature | Status | Notes |
|---|---|---|
| 5 registers, unlimited staff | ❌ | Plan gating. |
| Profit reports & scheduled summaries | 🟡 | Profit possible from `cost` field. Scheduled summaries ❌. |
| Low-stock and void alerts | ❌ | Needs inventory + push/Messenger. |
| Loyalty, suppliers & POs (as released) | 🟡 | Vouchers ✅. Loyalty/points, suppliers, POs ❌. |
| Multi-branch dashboard | ❌ | **No Branch model exists** (only Tenant). |
| Priority support + quarterly visit | — | Service. |

### Presence — ₱1,499/mo (service + template)
| Feature | Status | Notes |
|---|---|---|
| Website with menu synced from POS | 🟡 | 3rd Space site works (menu, gallery, events, bulletin). Needs a per-tenant template. |
| Own domain | ❌ | Vercel custom domains per tenant. |
| Google Business Profile setup | — | Service. |
| Monthly Google posts & review requests | — | Service. Review request after order ❌. |

---

## 2. Recommendations

### Remove or reword (we'd be selling things that don't exist)
1. **Pro: "Loyalty, suppliers & POs (as released)"** → remove. "As released" reads as vaporware. Replace with "Promo codes & vouchers" (built) until loyalty ships.
2. **Pro: "Multi-branch dashboard"** → change to "Multi-branch (coming)" or drop until we have a 2-branch customer. Needs a Branch model first.
3. **Pro: "scheduled summaries"** → drop for now; keep "Profit reports".
4. **Starter: "kitchen tickets"** → keep, but build it before launch (small).
5. **Starter: "Offline selling"** → keep (it's a must in the provinces), but it's the #1 engineering risk. Don't pitch it to pilots until it works.

### Add (already built, not on the pricing page)
1. **Growth: "Promo codes & vouchers"** — voucher system ✅.
2. **Growth: "Sold-out toggle that updates your online menu"** — ✅.
3. **Growth: "Delivery with distance-based fee + map pin"** — ✅.
4. **Growth: "Order tracking page for customers"** — ✅ (`/track`).
5. **Growth: "Pay Later and split payment (cash + GCash)"** — ✅.
6. **Starter: "Online menu link (view only)"** — new, cheap. Lets free users show their menu; ordering is the Growth upsell.

### Add (not built, worth it)
1. **SC/PWD 20% discount** on every plan — legal requirement for food businesses. Only in the demo today.
2. **Audit log** (voids, discounts, price edits) — it's half of what "cash control" means to owners.

---

## 3. Customer ordering (the engineering focus)

What 3rd Space already does, end to end:

| Step | Status |
|---|---|
| Menu with categories, photos, modifiers (single/multi, required, max) | ✅ |
| Order types: dine-in (table picker), takeout (pickup time), delivery | ✅ |
| Delivery: map pin, address details, distance, delivery fee | ✅ |
| Payment: GCash (ref + sender + screenshot), cash, Pay Later, split | ✅ |
| Vouchers / discount codes at checkout | ✅ |
| Order status: pending → confirmed → preparing → ready → completed / cancelled | ✅ |
| Customer tracking page | ✅ |
| Staff sees and updates orders in admin dashboard | ✅ |
| Kitchen ticket printed when an order is confirmed | ❌ |
| Customer notified when status changes (SMS / Messenger) | ❌ |
| Table QR that pre-fills the table number | 🟡 (table picker exists; QR per table ❌) |
| Multi-tenant: `shopname.sinop.ph/order` per business | ❌ |
| Dynamic QR Ph auto-confirm (no screenshot fraud) | ❌ (v2, PayMongo/Xendit) |

**Problem:** this all lives in two huge files (`order/page.tsx` 7,184 lines, `admin/dashboard/page.tsx` 19,015 lines). Porting = split into components under `src/components/app/`, scope every query by `tenantId`, and apply the audit's security fixes first.

---

## 4. Android / iOS apps

- **One app: "Sinop"** for staff and owners (cashier, orders, inventory, owner view, PIN login). Same Next.js app wrapped with **Capacitor** (doc 07 §1). Free download, subscription sold on the web.
- **No customer app.** Customers order through the business's web link or QR; nobody installs an app to buy one coffee. A later "Add to Home Screen" PWA is enough.
- **Native-only bits Capacitor must handle:** Bluetooth/USB thermal printer, push notifications (new order, low stock), keep-screen-on, offline storage.
- **iOS:** App Store charges for a developer account ($99/yr) and reviews web-wrapper apps harder. Ship Android first; iPad later if customers ask.

---

## 5. Open decisions
- [ ] Apply the §2 remove/add list to `src/lib/site-config.ts` and the customer deck.
- [ ] Starter gets view-only menu link? (recommended)
- [ ] Order of work: plan gating → port ordering (multi-tenant) → kitchen ticket → offline → inventory/recipes.
