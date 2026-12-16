# 09 — App rebuild plan

_v1 · 2026-12-16 · Clean rebuild of the POS as a multi-business app. The 3rd Space code in `src/app/(legacy)` stays untouched and running until each part is ported; nothing new imports from it except `escpos.ts` logic._

## Decisions
- **One database, every record tagged with `businessId`.** Not one database per business. One DB is cheaper, easier to back up, and fine up to thousands of businesses. Isolation is enforced in code in three places:
  1. Every tenant model has a **tenant guard**: any query without `businessId` in its filter throws.
  2. `businessId` always comes from the **server session**, never from the request (headers, body, query).
  3. Automated isolation tests (Phase 1 exit check).
- **Separate database name `sinop`** (`SINOP_DB_NAME`) on the same cluster, so the new app can never read or write the live 3rd Space data.
- **Sessions in the database**, not signed cookies: random 32-byte token in an httpOnly cookie, only its SHA-256 stored. Expiry, logout and "log out everywhere" actually work.
- **Two kinds of login:**
  - **Owner / manager:** email + password (bcrypt), on any device.
  - **Staff:** PIN on a **paired register device** only. A 4-digit PIN is guessable, so it is useless without the device cookie, and it locks after 5 wrong tries.
- **Sinop HQ** (`/hq`): our own admin to see and manage every business (plan, status, counts). Access = emails listed in `SINOP_HQ_EMAILS`.
- **Plan limits enforced on the server** (`src/server/plans.ts`), not just hidden in the UI.
- **Server Actions** for forms (built-in origin check against CSRF), Route Handlers only where a device or webhook needs a URL.
- **Design:** all screens use the Step 5 design system (`src/components/app/ui`, `brand/tokens.css`).

## Phases
| Phase | Scope | Status |
|---|---|---|
| **1. Foundation** | DB + tenant guard, sessions, signup/login, staff + PINs, registers + device pairing, plan limits, audit log, HQ admin, security hotfixes | ✅ Done 2026-12-16 |
| 2. Menu | Categories, items (50 on Starter), modifiers, sold-out, photos (R2, auth-gated upload) | **done** (see below) |
| 3. Register (Starter core) | Real cashier on the design-system screen: cart, SC/PWD 20%, cash + GCash/Maya QR ref, sequential receipt numbers, receipt + kitchen ticket print, shift open/close | **done** (see below) |
| 4. Offline | Menu cache, offline order queue (IndexedDB), sync, offline print | **done** (see below) |
| 5. Reports | Today + 7 days (Starter), full history (Growth), daily close / X-Z style | **done** (see below) |
| 6. Online menu & ordering | `slug.sinop.ph`: view-only menu (Starter), ordering + tracking + delivery fee (Growth), ported from 3rd Space | **done** (see below) |
| 7. Growth features | Inventory + recipes, owner phone view, audit log screens, vouchers | **done** (see below) |
| 8. Android app | Capacitor wrapper, Bluetooth printer, push | **built, needs a real printer + Firebase to finish** (see below) |

## Collections (db `sinop`)
| Collection | Tenant-guarded | Key fields |
|---|---|---|
| businesses | — (HQ lists them) | name, slug, plan, status, profile (TIN, address, VAT) |
| users | — (login by email) | email (unique), passwordHash, businessId, role owner/manager |
| staff | ✅ | businessId, name, role cashier/manager, pinHash, active |
| branches | ✅ | businessId, name |
| registers | ✅ | businessId, branchId, name, deviceTokenHash, pairedAt |
| sessions | — (by token hash) | tokenHash, kind user/staff, ids, expiresAt (TTL) |
| loginattempts | — | key, count, expiresAt (TTL) |
| auditlogs | ✅ | businessId, actor, action, target, meta |

## Env
```
MONGODB_URI=...            # same cluster
SINOP_DB_NAME=sinop        # new app's database (default "sinop")
SINOP_HQ_EMAILS=you@x.com  # comma-separated HQ admins
```

## Where the code lives
- `src/server/` — everything that touches the database: `models.ts` (schemas + tenant guard), `session.ts`, `guards.ts`, `plans.ts`, `rate-limit.ts`, `audit.ts`, `validate.ts`, `actions/*` (Server Actions).
- `src/app/(app)/` — `/login`, `/signup`, `/app` (back office), `/hq`, `/pos` (register lock). `/demo` and `/design` stay as the design reference.
- `src/components/app/` — screens, built only from `ui/*`.

## Testing locally (never against the live cluster)
- Local MongoDB 8 runs as a Windows service. The `sinop-local` launch config points the app at `mongodb://127.0.0.1:27017`, db `sinop_dev`.
- Isolation tests: `pnpm dlx tsx scripts/test-isolation.mts` (npm: `npx tsx scripts/test-isolation.mts`). 19 checks; creates and drops its own temp database.

## Phase 2 (menu) — done

- Screens: `/app/menu` (items, categories, sold-out switch, search) and `/app/menu/add-ons` (size, milk, sugar level, extras; one group reused on many items).
- Server: `src/server/menu.ts` (read), `src/server/actions/menu.ts` (writes), `src/server/storage.ts` (photos).
- Money is centavos; the price field takes pesos (`pesos()` rejects negatives, 3 decimals, > ₱100,000).
- Plan limit (Starter 50 items) is checked on the server, not just by disabling the button.
- Every price change is audited (old → new). Sold-out, add-ons and category changes are audited too.
- Photos: client compresses, server re-encodes with sharp (800px square WebP, EXIF stripped). A non-image is rejected.
- **Storage env is `SINOP_R2_*`** (`ACCOUNT_ID, ACCESS_KEY_ID, SECRET_ACCESS_KEY, BUCKET, PUBLIC_URL`). It deliberately does NOT reuse the 3rd Space `R2_*` keys. Without them, dev saves to `public/dev-uploads/`; production refuses to upload.
- Tested: 24 isolation/validation checks, browser walkthrough (categories + reorder, add-on preset, item with photo, price edit, sold-out persists, 50-item limit banner), overflow at 5 widths on `/app/menu`, `next build`.
- Overflow re-checked on `/app/menu/add-ons` and `/app` (360, 768): clean.

## Phase 3 (register) — done

- `/pos`: PIN lock → open shift (starting cash) → selling screen → close shift (counted cash vs expected, over/short).
- Selling screen: menu tiles, add-on sheet, cart (dine-in / takeout / delivery, table no.), discounts (Senior 20%, PWD 20% — ID required; Promo — manager/owner only), cash keypad with change, GCash/Maya with a 6–13 digit reference, sequential 8-digit receipt numbers, receipt + kitchen ticket, shift Z-report.
- Server (`src/server/pricing.ts`, `register.ts`, `actions/register.ts`): prices come from the server's own menu, never the browser; each order has a `clientId` so a double tap or retry can't make two orders (also the hook for Phase 4 offline sync).
- Tested: 37 checks pass (13 new for pricing, bad input, receipt numbers, one open shift per register, tenant isolation of orders). Browser sale: 2 items, Senior 20% (₱164 → ₱131.20), ₱200 cash → ₱68.80 change; shift close with ₱600 counted showed expected ₱631.20, short ₱31.20. Overflow clean at 360/390/768/1024/1440.
- Fixed: the close-shift sheet was trapped inside the blurred header (clipped off screen). Fixed by rendering it outside the header.
- Known: `next build` sometimes fails in `(legacy)/layout.tsx` with a `next/font` Google Fonts fetch error. It is intermittent (passes on retry). Worth moving those fonts to `next/font/local` before the production deploy.

## Phase 4 (offline) — done

- **Loads with no connection:** `public/sw.js` (service worker, registered from the register screen in production) keeps the last good `/pos` page and the static files. Network first, saved copy when the network fails. Menu photos and logos are cached too. Logging out / locking clears the saved page.
- **Selling offline:** if the device is offline or the request fails mid-sale, the order is priced on the device with the same `priceOrder()` the server uses, saved in IndexedDB (`src/lib/offline-queue.ts`), and a **TEMPORARY SLIP** (`OFFLINE-n`) is shown/printed. The official gapless receipt number is issued when it syncs.
- **Sync:** on page load, when the browser comes back online, and every 20 s while something waits (`use-offline-queue.ts`). Oldest first. Safe to retry: the same `clientId` can never make two orders. The sale keeps its real time (`soldAt`, accepted only if within the last 3 days and not in the future).
- **Refused sales** (item removed, sold out, GCash ref already used…) are kept, marked "Refused" with the reason, and can be retried or discarded (two taps) from the strip under the top bar.
- **Close shift is blocked** while sales are waiting, so the drawer count matches.
- Tested: 39 checks pass (soldAt rules, offline pricing = server pricing). Real test with the production build and the server switched off: register reloaded from cache, cash + GCash sales saved as OFFLINE-1/2, server back → both synced as receipts 2 and 3 with their original times; a bogus saved sale showed "refused" and could be discarded.
- Fixed: the status strip pushed the Charge button off-screen on desktop (register height now flexes).
- `.claude/launch.json` has `sinop-local-prod` (port 3007) for testing the service worker; build first with the local Mongo URI.
- **Known limits:** the very first visit must be online (nothing cached yet). Locking the register is online-only. A sale made at a price that changed before syncing is re-priced by the server; if the customer's cash no longer covers it, it shows up as Refused. Print goes through the browser print dialog; Bluetooth/ESC-POS printing comes with the Android app (Phase 8).

## Phase 5 (reports) — done

- `/app/reports` (owner + manager): sales, orders, average sale, discounts; sales by day (or by hour for one day); how customers paid; order type; best sellers (top 10); Senior/PWD/promo discounts; by cashier; **Daily close** table (one row per day: cash / GCash / Maya / discounts / sales); **Shifts** (open shift = live X reading, closed = frozen Z reading with over/short).
- **Download CSV** (`/app/reports/export`): one row per sale with receipt no., Senior/PWD ID, payment reference, cashier. Cells that start with `= + - @` are quoted so a spreadsheet can't run them as formulas. Capped at 20,000 rows.
- **Plan limits are enforced on the server**, not by hiding buttons: Starter = last 7 days only (a hand-edited URL or CSV link is clamped to the same window); Growth/Pro = today, yesterday, 7 days, 30 days, this month, any custom range (max 366 days).
- Dates use Manila time (UTC+8, no daylight saving): a "day" is 00:00–24:00 Manila, not UTC.
- One aggregate query per page, always starting with a `businessId` match (the tenant guard requires it). Voided orders are ignored.
- Tested: 44 checks pass (Manila midnight boundary, plan clamping, junk dates, two businesses never mixing). Browser: figures reconcile with the sales rung up earlier (₱236.20, 3 orders, ₱32.80 discount, cash ₱185.20 / GCash ₱51.00; Z reading ₱631.20 expected vs ₱600 counted = short ₱31.20); CSV opens correctly; Growth shows the date range form; no overflow at 360.
- Fixed: the phone bottom tab bar scrolled sideways and hid Settings and Register; the 8 tabs now fit one row (45px each).
- Not done: compare with the previous period (+/- %), void/refund (so reports ignore voids but nothing creates them yet), per-branch filter (one branch for now).

## Phase 6 (online menu & ordering) — done

- **Public page** `/m/{slug}` (no login, every plan): shop name, phone, address, categories, photos, prices, sold-out items. On Starter it is view-only. Unknown or suspended shops show 404. Only name, phone, address, menu and ordering settings ever leave the server.
- **Ordering** (Growth/Pro, owner turns it on): cart, options, pickup or delivery, name + PH mobile number (+ address for delivery), pay cash/GCash/Maya **on pickup or delivery** (no online payment yet). Customer lands on `/m/{slug}/order/{token}`: a progress page that refreshes itself.
- **Owner page** `/app/online`: copy/open the public link, switch ordering on/off ("accepting right now"), pickup/delivery, delivery fee, minimum order, message on the page. Inbox of open orders: Accept → Ready → (Out for delivery) → **Paid & done**, or Cancel with a reason the customer sees.
- **Paid & done records a normal sale** in the open shift (so reports, X/Z and the drawer include it), with delivery fee, receipt number and the order's id as its `clientId` so a double tap can't count it twice. Needs an open shift.
- **Safety**: prices, fee and total are always the server's (the browser only sends item ids, quantities, option ids). Checked: unknown/other-shop items, missing required options, minimum order, delivery off, huge totals, bad phone/address. Abuse limits: 8 orders per IP per 10 min, 5 per phone per 30 min, 3 open orders per phone, 40 open per shop, hidden honeypot field. Tracking needs the shop **and** a 128-bit secret token; the page never shows the phone number or address back. Status changes use a compare-and-set so two staff tapping at once can't skip a step.
- Tested: 55 checks pass (11 new). Browser: 2-item delivery order ₱101 + ₱40 fee = ₱141 placed on a phone-size screen, walked through every status, recorded as receipt 4 (delivery, fee ₱40.00); Today report went ₱236.20 → ₱377.20; unknown token = 404; no overflow at 360/390.
- Not done: push/SMS/sound when an order arrives (inbox refreshes every 20 s; push comes with the Android app in Phase 8), online payment (GCash/Maya links), delivery zones/rider assignment, customer order history, QR image of the link, custom subdomain `slug.sinop.ph` (the path form `/m/slug` works now; subdomain needs DNS + middleware rewrite at deploy time).
- Phone bottom tabs: 8 icons fit at 45px; an HQ account has 9 (40px). Only Sinop staff see HQ.

## Phase 7 (growth features) — done

- **Stock** `/app/stock` (Growth/Pro): ingredients and products with a unit (pcs, g, kg, ml, L), amount on hand and a "warn me at" level. Restock, count, waste, edit, remove. Every change is written to a stock history (who, how much, why). **Recipes**: on the same page, say how much of each stock item one sale of an item uses; items you leave empty aren't tracked.
- **Stock comes off by itself** when a sale is rung up at the register, and when an online order is marked Paid & done. Keyed by receipt number, so a retry can't take it off twice. A stock problem never blocks or loses a sale. Stock can go below zero (more sold than counted in): it's shown in red with a hint to recount.
- **Vouchers** `/app/vouchers` (Growth/Pro): percent or peso-amount off, minimum spend, max uses, last day (Manila time), turn off/on, delete. At the register a "Voucher" chip appears (online only): the cashier types the code, the server checks it, the bill shows the discount, the receipt says Voucher and reports count it under Discounts. The **server** looks the code up and decides the amount; the last use can only be taken once even from two registers at the same instant (conditional update), and a failed sale gives the use back. Wrong codes are rate-limited per register.
- **Activity** `/app/activity`: the latest 150 recorded actions in plain language (discounts, shifts, online orders, stock, recipes, vouchers). Read-only.
- **Owner phone view**: Home now opens with today's sales, orders, open online orders and low-stock count (tap to jump). The phone bottom bar is five main links + Register + **More** (Stock, Vouchers, Activity, Staff, Registers, Settings), 60px per tab at 360 wide (was 40 to 45px).
- Tested: 64 checks pass (9 new: recipe math, deduct once, below zero, stock isolation between businesses, voucher math and rules, concurrent last-use claim, per-business unique codes). Browser: voucher WELCOME10 took ₱10 off ₱100 (receipt 5, Discount ₱10.00 in the activity log); a ₱151 sale of 2 × a milk-recipe item took 300 ml off (1000 → 700, move tied to receipt 6); wrong code refused; Home shows ₱618.20 today (all three sales, online + register); no overflow at 360 on Home/Stock/Vouchers/Activity.
- Not done: stock for online orders is taken only when the owner finishes them (not when placed), vouchers on the online page and offline register, per-customer voucher limits, stock history screen (data is recorded), low-stock push/SMS (Phase 8), purchase orders/suppliers, stock by branch.
- Known: a voucher sale needs a connection; if the connection drops mid-sale the register shows "Vouchers need a connection" instead of queueing it; the cashier takes the voucher off and the sale is queued at full price.

## Phase 8 (Android app) — built

- **`android-app/`**: a Capacitor 7 shell that opens the hosted web app (updates reach phones instantly, no store review). One codebase, two builds: `pos` (opens `/pos`, "Sinop Register", for the counter tablet) and `owner` (opens `/app`, "Sinop Owner"). Only your own site can be shown in it (`allowNavigation`); plain http is refused except for local testing; backups off. Build steps are in `android-app/README.md`.
- **Bluetooth printing**: receipts and kitchen tickets are built as ESC/POS bytes by our own tested code (`src/lib/sinop-escpos.ts`: 58 mm = 32 columns, 80 mm = 48; plain ASCII, "PHP" instead of ₱, long names wrap, price stays on the last line) and sent through the `capacitor-thermal-printer` plugin. A **Printer** button in the register bar (visible only inside the app) searches for printers, saves the choice on that tablet, and prints a test page. No printer / printer off / not in the app: the normal print dialog opens, so the customer always gets a receipt.
- **New-order alerts**: (1) the Online page beeps and shows a count in the tab title when a new order arrives (works in any browser). (2) Phone push through Firebase: the app registers the phone's token (`registerPushToken`, owner login required), the server sends via FCM HTTP v1 when an order is placed (`src/server/push.ts`, fire-and-forget, dead tokens removed). Needs `SINOP_FCM_SERVICE_ACCOUNT` + `google-services.json`; without them it silently does nothing.
- Tested: 72 checks pass (8 new: receipt bytes, widths 58/80, ASCII-safe, wrapping, kitchen ticket has no prices, base64, push no-op without credentials, push tokens per business). **Debug APK builds** (4.9 MB), installs and launches on the Android emulator, loads the register from the dev server, and the WebView sees `Capacitor.isNativePlatform() = true` with both native plugins; calling the printer plugin with no printer answers "Printer is not connected!" as it should.
- **Not verified (can't be without hardware/accounts):** printing on a real Bluetooth printer (paper width, character set, cutter); an actual push arriving (needs your Firebase project). The first thing to do with a real printer is the test page, then a real receipt.
- Notes: the printer plugin is a third-party package (`capacitor-thermal-printer`, bundles the Rongta printer SDK, ~7 MB); pinned to 0.2.5 and worth a look before a Play Store release. The pre-existing `src/lib/escpos.ts` (old 3rd Space app) is untouched. Release signing key must be made and backed up by you (README).
- Not done: iOS (no plan yet), USB/LAN printers, cash-drawer kick, scanning barcodes with the camera, Play Store listing and screenshots, auto-update prompts.

## Phase 9 (Google sign-in for owners) — built

- **Who:** owners and managers. Cashiers keep the PIN. Email + password still works as a fallback.
- **Flow:** "Continue with Google" on /login and "Sign up with Google" on /signup -> Google -> `/api/auth/google/callback`. A returning person goes to /app. A new person lands on **/signup/business** (business name, type, their name, optional phone) and only then is the business, branch, register and owner created. A half-finished sign-up leaves nothing behind (the pending profile expires after 30 minutes).
- **Matching:** by Google's permanent id (`googleSub`, unique), never by email alone. If a password account has the same email and Google says it's verified, Google is linked to it. If that email is already tied to a different Google account, sign-in is refused. Unverified Google emails are refused.
- **Security:** OAuth code flow + PKCE (S256), random state in a 10-minute httpOnly cookie scoped to `/api/auth/google`, token issuer/audience/expiry checked, client secret only on the server, sign-in start is rate-limited. Written directly with `fetch` + Node crypto: no auth library (the one I first picked, `arctic`, is flagged deprecated on npm, so it was removed). Google-only accounts have no password hash.
- **Android app (built):** Google blocks sign-in inside an app window, so the button opens Google in the phone's browser (Chrome Custom Tab) and the browser comes back through `sinop://auth`.
  1. The app makes a random secret, keeps it in `localStorage`, and opens `/api/auth/google?app=<sha256 of the secret>`.
  2. Same Google flow as the web. At the end, instead of a cookie, the callback stores a one-time code (`AppHandoff`, 2 minutes, one use) and shows a tiny page that opens `sinop://auth?code=…`.
  3. The app trades the code plus its secret at `/api/auth/google/claim` **inside the app window**, which sets the session cookie there. Another app that catches the link can't use the code without the secret.
  4. A brand-new Google person gets the same "set up your business" form, inside the app.
  - Needs the two official Capacitor plugins `@capacitor/app` and `@capacitor/browser` and the `sinop` intent filter in the manifest (both are in `android-app/`). Apps built before this have no browser plugin, so they keep the button hidden.
  - No new Google setup: it reuses the same Web client and redirect URI.
  - Tested in the emulator against a local server: tap, Chrome tab opens Google, link returns, app lands signed in. Not tested with a real Google account (needs your keys).
  - Gotchas found: Capacitor's `addListener` result has no `.catch` (wrap it in `Promise.resolve`); `crypto.subtle` doesn't exist on plain `http` pages (there's a small SHA-256 fallback for local testing); `npx cap sync` changes only the config, not the Gradle `applicationId`, so the installed package id is still `ph.sinop.register` whichever mode you sync.
- **Dropdowns:** one `Select` component (`ui/form.tsx`): a real <select> (phones keep their easy picker) styled like the text inputs (48px, same border, focus ring, chevron). Used on signup, item, staff, stock, voucher, HQ and the marketing demo form.
- **Setup you must do once:** Google Cloud Console -> new project -> OAuth consent screen (External, app name Sinop, logo) -> Credentials -> OAuth client ID (Web). Authorized redirect URIs: `http://localhost:3006/api/auth/google/callback` and `https://<your app domain>/api/auth/google/callback`. Put `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env.local` and Vercel (and `SINOP_APP_URL` = your app's public address in production). Publish the consent screen ("In production") or only 100 test users can sign in. The name+email scopes need no Google review. Without the two variables the Google buttons simply don't show.
- **Tested:** 14 new checks (86 total): claim validation (wrong app, expired, wrong issuer, unverified email), auth URL (state, PKCE, no secret in URL), code exchange with a faked Google (sends verifier + secret, rejects a token for another app), new / returning / linked / conflicting accounts, one Google account = one user, rollback, expiry. Browser: route redirects (to Google, bad state, cancelled), sign-up page and the onboarding form on a 390px phone (no overflow, select/input/button all 48px), full onboarding submit created the business and signed in. **Not tested:** a real Google sign-in (needs your keys); the first one is yours to try.

## Not done in Phase 1 (on purpose)
- Old 3rd Space security holes still open: unauthenticated `/api/upload`, `/api/debug/*`, `/api/seed*` endpoints, global login lookup. Only the header-spoofing fix is in. These go away when legacy is retired; if 3rd Space keeps running on this code, fix them first.
- Password reset. Needs an email provider; there is no reset yet, not even from HQ.
- "Log out everywhere" button (the sessions table already supports it).
