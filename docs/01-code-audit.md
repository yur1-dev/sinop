# 01 — Code Audit (lore-pos)

_Audited 2026-12-15 against `main` @ 427a677 + uncommitted tenant work._

## TL;DR
This is the **3rd Space café website + in-house ordering/admin app**, forked and half-way converted to multi-tenant. The *business logic* (orders, shifts, cash drawer, vouchers, ESC/POS printing, daily close) is real and battle-tested in one café. The *architecture* is single-shop: two giant page files, tenant-unaware routes, homemade auth. **Reuse the logic, rebuild the shell.**

---

## 1. What exists

| Area | Details |
|---|---|
| Stack | Next.js **15.3.6** (App Router), React 19, TypeScript, Tailwind v4, Mongoose 9 / MongoDB, Cloudflare R2 (S3 SDK), sharp, framer-motion, embla. npm lockfile (not pnpm). |
| Size | ~45.8k lines in `src/`. **`admin/dashboard/page.tsx` = 19,015 lines (171 `useState`)**, `order/page.tsx` = 7,184 lines. |
| Marketing pages | `/`, `/about`, `/menu`, `/events`, `/gallery`, `/bulletin`, `/store`, `/vouchers`, `/track` — all 3rd Space–branded content. |
| Ordering | Customer QR/online ordering (`/order`): dine-in / takeout / delivery, item options (single/multi groups), map-based delivery address + distance, GCash proof-of-payment upload to R2, order tracking (`/track`). |
| Staff/admin | One dashboard with tabs: orders board, menu CRUD, discounts, crew accounts, vouchers, analytics. Crew can punch orders (`source: "crew"`). |
| Payments | Cash (cash received / change), GCash (manual ref + screenshot), split cash+GCash, "pay later"/tabs. **No gateway integration.** |
| Shift & cash | Open/close shop with starting cash, paid-in/paid-out log, shift reports, daily close → `DailyReport`, CSV export. |
| Costing | `MenuItem.cost` + `/api/seed-costs` (gross margin per item). No ingredient-level inventory. |
| Printing | `lib/escpos.ts` — ESC/POS byte builder with raster logo (Web Serial/Bluetooth-style thermal printing). Very reusable. |
| Promos | Admin %-discounts, review-voucher codes (`Redemption`), server-side voucher validation. |
| Real-time | `lib/sse.ts` in-memory SSE + `/api/dashboard-poll` polling. |
| Auth | Custom HMAC-signed cookie `3s_session` (`role:tenantId:displayName`), bcrypt passwords, roles `admin` / `staff`. |
| Models | `Tenant` (new), `Account`, `MenuItem`, `Order`, `Redemption`, `Discount`, `Post`, `OthersPreset`, schemaless `Setting`, `ShiftReport`, `DailyReport`. |
| Multi-tenant (WIP, uncommitted) | `tenantId` added to Account/MenuItem/Order/Redemption; `lib/tenant.ts` resolves tenant from session header or `?t=` slug; scoped: menu, orders, vouchers, login. |

## 2. Missing for a sellable MVP
1. **Tenant signup/onboarding** — no way to create a business, owner account, or branch.
2. **Tenant scoping everywhere** — still global: `discounts`, `shop-status` (one `shopStatus` doc for *everyone*), `shift-reports`, `daily-close`, `reports/export`, `posts`, `others-presets`, `upload`, `admin/cleanup`, `debug/wipe-data` (wipes **all tenants**).
3. **Real cashier POS screen** — the current flow is a customer-ordering page reused by crew, not a fast tablet register (keypad, quick tender, hold/park, refunds/voids with reason).
4. **Inventory** — no stock, ingredients, recipes, deductions, low-stock alerts, suppliers, POs.
5. **BIR-compliant receipts** — no TIN, VAT/non-VAT, VATable/VAT-exempt/zero-rated breakdown, SC/PWD 20% + VAT exemption, sequential non-resettable OR/invoice numbers, X/Z readings, grand total accumulator, e-journal, void log. Without these it **cannot be sold as a POS in PH** (see §3).
6. **Offline mode** — zero (no service worker, no IndexedDB, no queue). Café Wi-Fi drops = no sales.
7. **Billing/subscriptions** for your own SaaS (plans, trials, invoices — PayMongo/Xendit for PH).
8. **Owner mobile view** — dashboard isn't designed for phone monitoring.
9. **Multi-branch** model (Tenant → Branch → Register).
10. **Tests, error monitoring, audit log, backups.**

## 3. Tech debt & risks

### 🔴 Security (fix before any second tenant touches it)
- **Tenant spoofing:** `resolveTenantId` trusts `x-tenant-id` from request headers. Middleware only *sets* it for authenticated requests; on public routes (`GET /api/menu`, `POST /api/orders`, `/api/vouchers*`) it calls `NextResponse.next()` **without stripping** a client-supplied `x-tenant-id`. Anyone can `curl -H "x-tenant-id: <other>"` and read/write another business's data. Fix: always delete incoming `x-tenant-id/x-role/x-display-name` in middleware.
- **Login collision:** `username` is now unique *per tenant*, but both login routes `findOne({ username })` globally → first match wins; wrong tenant / wrong account login.
- **Unauthenticated `/api/upload`** — anyone can upload to your R2 bucket (cost + abuse). Not in any middleware list.
- **Unprotected/legacy routes:** `/api/debug/*` (backfill-daryl, fix-daryl, reset-shift, wipe-data), `/api/seed`, `/api/seed-costs`, `/api/fix-shift-report` — one-off scripts living as production endpoints. `admin/cleanup` deletes **all tenants'** orders, gated only by a `?key=` query string (leaks into logs).
- **Session token:** no expiry inside payload (only cookie maxAge), non-constant-time signature compare, hardcoded fallback secret `"3rdspace-change-this-secret"`, can't be revoked, role change doesn't apply until re-login.
- Any logged-in staff can create discounts (`requireStaffSession`, no admin check) and see the CSV export of everything.
- Cookie `domain: .3rdspace.shop` and CDN URL `cdn.3rdspace.shop` hardcoded.

### 🟠 Architecture
- **19k-line dashboard / 7k-line order page** — unmaintainable, can't be reused for a cashier screen or mobile view. Biggest single debt.
- In-memory SSE (`lib/sse.ts`) **doesn't work on Vercel** (each function instance has its own `Set`) — that's why polling exists. Use Pusher/Ably/Upstash or just polling.
- Order number generation is client-style random, not sequential — incompatible with BIR invoice series.
- Schemaless `Setting` / `ShiftReport` / `DailyReport` (`strict: false`) — no validation, easy to corrupt.
- Mixed DB access styles (raw `mongoose.connection.db.collection()` vs models) — bypasses schema & tenant scoping.
- Money stored as JS `Number` floats — use integer centavos.
- Backup files committed (`*.bak`, `*.backup`), Python script in `src/`, root-level image scripts, `reset-pw.js`.
- `eslint.ignoreDuringBuilds: true` — lint errors silently ship.
- No tests at all.
- Package name still `3rd-space`, README is create-next-app default.

### 🟡 BIR reality check (important, honest)
- Selling a POS in the Philippines that issues receipts requires the software to be **BIR-accredited (CAS/POS accreditation)** and each merchant's machine to get a **Permit to Use (PTU)** per RDO. Since RR 7-2024 / the EOPT Act, "Official Receipts" became **Sales Invoices**, and RR 11-2024 + the new **Electronic Invoicing System (EIS)** rules are rolling out for larger taxpayers.
- Accreditation takes months and requires a registered company, system documentation, and a demo. **You can't claim "BIR-ready" on day 1.** Sentra's biggest moat is exactly this.
- MVP path: issue **"Order Slips / Acknowledgment Receipts — not valid for claim of input tax"** and position for non-VAT micro-businesses that still use manual BIR-registered booklets, while you build to the spec and apply. (Covered in the master plan.)

## 4. Reuse vs rewrite

| Keep (port into clean modules) | Rewrite |
|---|---|
| `lib/escpos.ts` (thermal printing) | Admin dashboard → split into `/app/(pos)` cashier, `/app/(admin)` back office, `/app/(owner)` mobile |
| Order domain logic in `api/orders/route.ts` (dup-submit guard, server-side availability check, voucher validation, delivery rate-limit) → move to `src/lib/services/orders.ts` | Auth → NextAuth v5 (Credentials + PIN login for cashiers) or Better Auth, sessions in DB, tenant/branch in session |
| Shift / cash drawer / paid-in-out / daily close concept | Tenant scoping → a single `withTenant()` helper / Mongoose plugin that auto-adds `tenantId` to every query |
| Menu option-group schema (`OptionGroupSchema`) | Money → integer centavos; sequential invoice counters per branch |
| GCash proof upload + R2 helper (`lib/r2.ts`, `compressImage.ts`) | Real-time → polling or managed pub/sub |
| CSV export idea, analytics tab ideas | All 3rd Space marketing pages → new Sinop marketing site (Step 4) |
| `Tenant` / `tenantId` indexes you started | Delete: `api/debug/*`, `seed*`, `fix-shift-report`, `*.bak`, `src/fix_dashboard.py`, root scripts |

### Recommendation
Start a **clean app structure inside this repo** (`src/app/(marketing)`, `(pos)`, `(admin)`, `(owner)`) and *port* proven logic into `src/lib/services/*` instead of patching the 19k-line file. Keep 3rd Space running on its original repo as your **pilot customer #1** — it's your best testimonial and case study.

### Immediate hotfixes if this code serves real traffic
1. Strip `x-tenant-id`/`x-role`/`x-display-name` from incoming requests in `src/middleware.ts`.
2. Login: require tenant slug (`/login?t=slug` or `username@slug`) and query `{ tenantId, username }`.
3. Auth-gate `/api/upload`; delete `/api/debug/*`, `/api/seed*`, `/api/fix-shift-report`.
4. Throw if `AUTH_SECRET` is missing.
