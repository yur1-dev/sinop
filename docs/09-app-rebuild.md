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
| 3. Register (Starter core) | Real cashier on the design-system screen: cart, SC/PWD 20%, cash + GCash/Maya QR ref, sequential receipt numbers, receipt + kitchen ticket print, shift open/close | |
| 4. Offline | Menu cache, offline order queue (IndexedDB), sync, offline print | |
| 5. Reports | Today + 7 days (Starter), full history (Growth), daily close / X-Z style | |
| 6. Online menu & ordering | `slug.sinop.ph`: view-only menu (Starter), ordering + tracking + delivery fee (Growth), ported from 3rd Space | |
| 7. Growth features | Inventory + recipes, owner phone view, audit log screens, vouchers | |
| 8. Android app | Capacitor wrapper, Bluetooth printer, push | |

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
- Not yet checked: overflow at 5 widths on `/app/menu/add-ons` and `/app` after the nav change (the browser pane hung mid-check).

## Not done in Phase 1 (on purpose)
- Old 3rd Space security holes still open: unauthenticated `/api/upload`, `/api/debug/*`, `/api/seed*` endpoints, global login lookup. Only the header-spoofing fix is in. These go away when legacy is retired; if 3rd Space keeps running on this code, fix them first.
- Password reset. Needs an email provider; there is no reset yet, not even from HQ.
- "Log out everywhere" button (the sessions table already supports it).
