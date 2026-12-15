# 07 — Play Store, Branding, BIR Licensing, Payments & Billing

_v1 · 2026-12-15 · Policy and regulatory items are marked **verify**: rules change, so check before acting._

## Short version
- **Play Store:** free download. The subscription is bought on sinop.ph, never inside the app.
- **Branding:** every plan gets the café's logo and colors plus "Powered by Sinop". A separate white-label app is a premium job for chains, later.
- **BIR:** Sinop is accredited once. Each café uses it under its subscription and gets its own Permit to Use per register. Filing help is a paid service.
- **Payments:** money always goes straight to the café's own account. Sinop records payments and never holds money.

---

## 1. Play Store
**Approach:** wrap the web app in **Capacitor**: one codebase, one Android app.
- Why native at all: most cheap 58mm Bluetooth printers use classic Bluetooth, which Web Bluetooth (Chrome) can't use. Capacitor + a printer plugin fixes that.
- iOS later, same wrapper.

**Subscriptions (verify Google Play payments policy before launch):**
- Sign-up and payment happen on sinop.ph or through Mom. The app only logs in.
- The free Starter plan works fully in the app.
- Paid features show "Available on Growth" with **no price, no buy button, no link to pay**. Pointing users to outside payment can get an app rejected.
- The alternative is Google Play Billing: 15% of subscription revenue plus extra work. Not worth it for B2B.

**Developer account (verify current rules):**
- US$25 one-time.
- **Personal** account: needs a closed test with 12 testers for 14 days before publishing.
- **Organization** account: skips that, needs a D-U-N-S number → register the business first (fits the DTI → SEC plan).

## 2. Custom branding
| Level | What they get | Price |
|---|---|---|
| **Branded** (every plan) | Their logo + primary color on register, receipts, owner app, website, order page. "Powered by Sinop" footer. | Included |
| **Custom site** (Presence) | Website designed around their café, own domain, no visible Sinop branding on the site. | Presence ₱1,499/mo |
| **White-label app** (later) | Their own Play Store app under their name. | e.g. ₱30–50k setup + monthly. Chains/franchises only. |

- **How we build Branded:** the design system already runs on CSS variables. Add `logoUrl`, `brandColor` and `brandColorDark` to the business settings. Override `--color-pandan-*` per business. Auto-check contrast and fall back to pandan if a color fails.
- **White-label:** every app update has to ship under every client's listing. Only build it when a chain asks and pays.

## 3. BIR accreditation & "licensing" (verify with a tax CPA)
1. **Sinop gets accredited** as POS software, for a specific version. Big changes may need notifying BIR or re-accreditation.
2. **Each café (the taxpayer) applies for a Permit to Use (PTU)** for every register at its own BIR office, using our accreditation details. Each register gets its own machine ID.
3. **The license is the subscription.** The subscription terms grant the right to use Sinop. There's nothing separate to sell.
4. **Sinop must produce what BIR requires:** correct sales invoices, sequential numbers, an electronic journal, X/Z readings, a running grand total, void/reprint marks, SC/PWD handling.
5. **Paid service:** PTU filing help, e.g. ₱1,500–3,000 per register.

Accreditation unlocks VAT-registered businesses and bigger accounts.

## 4. How customer payments work
**Rule:** money goes from the customer straight to the café. If Sinop collects and passes on money, BSP will likely treat it as a payment service needing a license. Don't.

| Method | MVP | Later |
|---|---|---|
| **Cash** | Record tender, show change, track the drawer at shift close. | Same |
| **GCash / Maya** | The café's own static QR sticker. Cashier types the reference number. Someone checks the payment arrived. | **Dynamic QR Ph** via PayMongo or Xendit (fees roughly 1.5–2.5%, **verify** current rates). QR for the exact amount; payment confirms itself through the gateway's webhook. |
| **Card** | The café keeps its own bank/Maya terminal. Cashier picks "Card" and types the approval code. | Sinop on an Android card terminal (Maya, Sunmi) through a partnership. Year 2+. |
| **Online order link** | — | PayMongo/Xendit checkout, paid into the café's own account. |

**Gateway setup:** each café opens its **own** PayMongo or Xendit account (their KYC, their money), and Sinop connects to it. Xendit's xenPlatform is built for software serving many merchants; evaluate it in v2.

**Data model now:** store `method` (cash/gcash/maya/card/other), `amount`, `reference`, `approvalCode`, `confirmedBy` (manual/webhook), `confirmedAt`, so adding gateways later needs no migration.

## 5. How cafés pay Sinop
- **Billing periods:** Weekly, Monthly, Yearly.
  - **Yearly:** 10 months for 12 (2 months free). Push this one: cash up front, fewer cancellations.
  - **Monthly:** the main price (Growth ₱799, Pro ₱1,499).
  - **Weekly:** Growth only, ₱249/week (about ₱1,079/mo, so monthly stays the better deal). Set up by hand at first and paid by GCash. Not on Pro. Watch GCash fees and the time spent chasing payments; drop it if it eats more than it brings in.
- **Months 1–6:** invoice for the chosen period paid by GCash, Maya or bank transfer, with a Messenger reminder.
- **Later:** automatic monthly billing through PayMongo or Xendit (card or e-wallet).
- **When they don't pay:**
  - Day 0–7: grace period, reminders.
  - Day 8–14: reports and the owner app lock; **the register keeps selling.**
  - Day 15+: register goes read-only; data stays and can be exported. Never cut a register mid-service.
- **Our own invoices:** Sinop issues BIR invoices for subscriptions (own booklet or system). The CPA sets it up.

## 6. Open decisions
- [ ] Personal vs organization Play developer account (depends on DTI/SEC timing)
- [ ] PayMongo vs Xendit for dynamic QR Ph (compare fees, platform/sub-account support)
- [ ] PTU filing help price
- [ ] Weekly plan: keep after 3 months? (check fees, chasing time, churn)
- [ ] White-label pricing, when the first chain asks
