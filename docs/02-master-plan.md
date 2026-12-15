# 02 — Master Plan: Sinop

_Version 1 · 2026-12-15 · Owners: Sayu (product/eng) + Mom (sales/onboarding)_
_Brand name: **Sinop** (from *masinop*), picked in Step 3 (`brand/`). "Lore" was the working name._

---

## 1. Vision, positioning, pitch

**Vision:** Every small Philippine business runs like it has a manager, a bookkeeper and a marketer, for the price of a daily kape.

**Positioning:** Sinop is the **POS that also gets you customers**. Competitors sell a cash register in the cloud. We sell the register **plus** the website, the Google Maps listing and the online ordering link, all set up in person by a real person (Mom) who will pick up the phone.

**One-sentence pitch:**
> **"Sinop runs your counter, tracks your stock, and brings in new customers online, all set up for you, in person, in one day."**

Taglish version (for FB/TikTok):
> **"POS, inventory, at website mo, isang bayad na lang. Kami pa mag-se-set up."**

**Honest framing:** On pure POS features we will be behind Sentra/StoreHub/UTAK for 12+ months. We win on **bundle + service + price + local trust**, not on feature count. Don't market against them on features. Market on "we set it all up and we're nearby".

---

## 2. Target customers & pains

### Beachhead (first 6 months): independent cafés & small restaurants in Nueva Ecija → Central Luzon
1–2 branches, 2–10 staff, ₱150k–₱1.5M monthly sales, owner usually also works the counter.

| Pain | What it looks like today | What Sinop does |
|---|---|---|
| Cash leakage / "kupit" | Notebook + calculator, end-of-day cash never matches | Shift open/close with starting cash, paid-in/out, variance shown on owner's phone |
| No idea what's profitable | Owner guesses which drinks make money | Recipe costing → margin per item, best/worst sellers |
| Ingredients run out or spoil | Discover no oat milk mid-rush | Stock deducted per sale via recipe, low-stock alerts |
| Can't leave the shop | Owner must be at counter to "bantay" | Owner mobile view: live sales, voids, cash on hand |
| GCash chaos | Screenshot verification in Messenger, fake receipts | Ref no. capture + (v2) dynamic QR Ph auto-confirm |
| Invisible online | No website, unclaimed/wrong Google Maps pin, FB page only | Bundle: website + GBP optimization + online ordering link |
| BIR anxiety | Manual booklets, fear of audits | Clean daily sales journal/Z-reading-style reports now; accredited version later |
| Tech is intimidating | Tried Loyverse, gave up | Mom sets it up on-site, trains staff, Taglish UI |

### Later segments
- **v2 (month 6–12):** milk tea / food kiosks, bakeries, small retail (sari-sari+, boutiques, pharmacies-lite).
- **v3 (12+):** clinics/salons (appointments + POS), multi-branch franchises.

Don't target clinics until appointments exist. Clinics need booking, patient records and PhilHealth, which is a different product.

---

## 3. Competitor teardown

_Prices are public list prices found Dec 2026; verify before quoting to customers._

| | **Sentra POS** | **StoreHub** | **Qashier** | **UTAK** | **Loyverse** | **Sinop (plan)** |
|---|---|---|---|---|---|---|
| Price | Free to start; paid tiers not public | ₱1,874–₱7,499/mo (Starter from ₱2,249) | Free Lite; Essential ₱14,490/yr, Growth ₱21,490/yr (ex-VAT) | ~₱1,500/mo (intro ~₱2,333 first 6 mo) | Free POS; paid add-ons (~US$25/mo each) | Free / ₱799 / ₱1,499 per branch |
| BIR-accredited | ✅ (core claim) | ✅ | ✅ | ✅ (verify) | ❌ in PH | ❌ at launch → apply month 6–9 |
| F&B features (modifiers, tables, KDS) | ✅ | ✅ | ✅ | ✅ strong F&B | Basic | ✅ modifiers/tables; KDS v2 |
| Inventory + recipes | ✅ | ✅ | ✅ | ✅ | Paid add-on | ✅ MVP (simple), v2 full |
| Owner mobile app | ✅ native | ✅ | ✅ | ✅ | ✅ | PWA (installable) MVP |
| AI | ✅ marketed | partial | ✅ "QashierGM" | ❌ | ❌ | v2–v3, narrow and useful |
| Hardware sold | ✅ | ✅ | ✅ (own terminals) | ✅ | ❌ | ❌ BYO tablet + recommended printer list |
| **Website + SEO + Google Business** | ❌ | Webstore only | Online store | ❌ | ❌ | ✅ **core differentiator** |
| **In-person setup** | Remote mostly | Sales reps (Metro) | Reps (Metro) | Reps | ❌ self-serve | ✅ **Mom, on-site, provincial** |
| Language | English | English | English | English | English | **Taglish UI option** |

### Where we can win
1. **Provincial, in-person.** The big players focus on Metro Manila, Cebu and Davao. Nueva Ecija, Pampanga, Tarlac, Bulacan and Pangasinan cafés get a Zoom demo at best.
2. **Customers, not just transactions.** The website + Google Maps + ordering link drives *revenue*, which is easier to justify than "a better register".
3. **Price under ₱1,500 with setup included.** Their hardware + setup bundles start around ₱20k.
4. **Migrate-from-notebook simplicity.** Fewer features, faster to learn.

### Where we lose (accept it)
- BIR accreditation (until we have it) → we can't serve VAT-registered or audit-conscious businesses at first.
- Enterprise/franchise needs, integrations, hardware financing.
- Brand trust vs funded companies → solved locally by Mom + testimonials.

---

## 4. Feature map

Legend: **MVP** = launch to founding customers (day 90) · **v2** = months 4–9 · **v3** = 9+ months

### 4.1 POS & ordering
| Feature | Tag |
|---|---|
| Tablet cashier screen: category tabs, item grid, search | MVP |
| Modifiers / option groups (size, milk, sugar, add-ons) — port from 3rd Space | MVP |
| Cart: qty, per-line notes, line & order discount, SC/PWD 20% discount field | MVP |
| Order types: dine-in (table no.), takeout, delivery (manual) | MVP |
| Hold / park orders, open tabs | MVP |
| Void & refund with reason + manager PIN | MVP |
| Thermal receipt (58/80mm ESC/POS via Web Bluetooth/USB) — port `escpos.ts` | MVP |
| Kitchen ticket print | MVP |
| Customer QR ordering at table / online ordering link | MVP (reuse 3rd Space flow) |
| Kitchen Display Screen (KDS) | v2 |
| Table map / floor plan | v2 |
| Split bill by item/person | v2 |
| Barcode scanning (retail) | v2 |
| Appointments / bookings (clinics, salons) | v3 |

### 4.2 Payments
| Feature | Tag |
|---|---|
| Cash with change computation, quick-tender buttons (₱100/₱500/₱1000) | MVP |
| GCash / Maya / bank via **static QR + reference no. capture** | MVP |
| Split tender (cash + e-wallet) | MVP |
| **Dynamic QR Ph via PayMongo or Xendit** (auto-confirmed, no screenshot fraud) | v2 |
| Card terminal integration | v3 (or never; use PayMongo/Maya terminal partner) |
| Payment reconciliation report per method | MVP |

### 4.3 Inventory
| Feature | Tag |
|---|---|
| Stock items with unit (g, ml, pcs), current qty, reorder level | MVP |
| Manual stock in / adjustment / waste with reason | MVP |
| Low-stock list + daily alert on owner view | MVP |
| Auto-deduct via recipes on sale | MVP |
| Stock count (physical count vs system) | v2 |
| Batch/expiry tracking | v3 |
| Transfers between branches | v3 |

### 4.4 Recipes & costing
| Feature | Tag |
|---|---|
| Recipe per menu item and per modifier (e.g., +oat milk deducts 200ml oat, adds ₱25 cost) | MVP |
| Auto cost & gross margin % per item | MVP |
| Menu engineering report (stars / plowhorses / puzzles / dogs) | v2 |
| Price-change impact simulator | v3 |

### 4.5 Suppliers & purchase orders
| Feature | Tag |
|---|---|
| Supplier list (name, contact, items supplied) | v2 |
| Purchase orders → receive → updates stock & unit cost | v2 |
| Suggested reorder from usage | v3 |

### 4.6 Staff, roles, shifts
| Feature | Tag |
|---|---|
| Roles: Owner, Manager, Cashier (permission matrix) | MVP |
| 4–6 digit **PIN login** on shared tablet; owner uses email login | MVP |
| Shift open/close, starting cash, paid-in/out, expected vs actual cash (port from 3rd Space) | MVP |
| Audit log (voids, discounts, refunds, price edits, who/when) | MVP |
| Time clock (clock-in/out) | v2 |
| Commission / tips tracking | v3 |

### 4.7 Reports
| Feature | Tag |
|---|---|
| Today dashboard: net sales, orders, avg ticket, payment mix, top items | MVP |
| Daily close report (X/Z-style) printable + CSV | MVP |
| Sales by item / category / hour / day / staff | MVP |
| Date range + compare to previous period | MVP |
| Sales journal export (BIR-style format) | MVP (non-accredited) → v2 accredited |
| Profit report (sales – COGS from recipes) | v2 |
| Scheduled email/Messenger summary at closing | v2 |

### 4.8 Customers & loyalty
| Feature | Tag |
|---|---|
| Optional customer name/phone on order | MVP |
| Stamp card (buy 9 get 1), via phone number | v2 |
| Points, vouchers (port Redemption/voucher logic), birthday promos | v2 |
| SMS/Messenger broadcast | v3 |

### 4.9 Multi-branch
| Feature | Tag |
|---|---|
| Data model: Tenant → Branch → Register from day 1 | MVP (model only) |
| Branch switcher + consolidated reports | v2 |
| Central menu with per-branch price/availability | v2 |

### 4.10 Offline mode
| Feature | Tag |
|---|---|
| PWA install, app shell cached | MVP |
| **Offline sales queue**: menu cached in IndexedDB, orders created offline with local IDs, synced when online; cash only while offline | MVP |
| Offline receipt printing (local Bluetooth/USB, no server needed) | MVP |
| Full offline (inventory, reports, conflict resolution) | v2 |

> Offline is non-negotiable for PH provincial Wi-Fi. It's also the hardest engineering item, so keep the MVP scope to "keep selling and printing, sync later".

### 4.11 BIR-compliant receipts
| Feature | Tag |
|---|---|
| Business profile: registered name, TIN, address, VAT/non-VAT, branch code | MVP |
| Receipt shows required fields + **"THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX"** while non-accredited | MVP |
| Sequential, non-resettable invoice numbers per register; void log; reprint marked "REPRINT" | MVP (build to spec now) |
| VAT breakdown (VATable, VAT-exempt, zero-rated, VAT 12%), SC/PWD exemption math | MVP |
| X-reading, Z-reading, grand-total accumulator, e-journal | MVP (build), v2 (accredited) |
| **BIR software accreditation + PTU assistance for customers** | v2 (apply month 6–9) |
| E-invoicing / EIS transmission | v3 (when it applies to our customer segment) |

### 4.12 Delivery integrations
| Feature | Tag |
|---|---|
| Manual "GrabFood / foodpanda" order type with commission % for correct net sales | MVP |
| Own delivery via online ordering link (from 3rd Space: map pin + distance fee) | MVP |
| Direct Grab/foodpanda API integration | **Don't build.** APIs are partner-gated; revisit with Deliverect-style aggregator at v3 |

### 4.13 Owner mobile app
| Feature | Tag |
|---|---|
| Mobile-first owner view (PWA): live sales, cash on hand, voids, low stock | MVP |
| Push notifications (big void, shift closed with variance, low stock) | v2 |
| Native Expo app (App Store/Play Store) | v3, only when customers ask. Store listings help trust (Sentra uses them) |

### 4.14 AI features (narrow, useful, cheap)
| Feature | Tag |
|---|---|
| "Ano'ng nangyari kahapon?" — plain-Taglish daily summary from the day's numbers | v2 |
| Menu import from a photo of the menu board / price list | v2 (big onboarding time-saver) |
| Reorder suggestions from usage trend | v3 |
| Anomaly alerts (unusual voids/discounts by a staff member) | v3 |

Don't put "AI-powered" in the headline. Sentra already owns that claim; "set up for you" is ours.

### 4.15 Online presence bundle (our edge)
| Feature | Tag |
|---|---|
| Business website template auto-filled from POS menu (menu always in sync) | MVP |
| Google Business Profile setup/optimization (service, done by Sayu) | MVP |
| Online ordering link + QR standee | MVP |
| Local SEO pages, reviews request after order | v2 |

### 4.16 Platform (invisible but required)
| Feature | Tag |
|---|---|
| Tenant signup + onboarding wizard | MVP |
| Strict tenant isolation (see audit) + automated tests for it | MVP |
| SaaS billing (PayMongo subscriptions or manual invoice + GCash at first) | MVP manual → v2 automated |
| Daily DB backups, error monitoring (Sentry), uptime check | MVP |
| Super-admin console (impersonate for support, with audit) | MVP |

---

## 5. Pricing

Per branch, billed monthly. Annual = 2 months free. Prices VAT-exclusive once VAT-registered.

| | **Starter** | **Growth** ⭐ | **Pro** |
|---|---|---|---|
| Price | **Free** | **₱799/mo** | **₱1,499/mo** |
| Registers | 1 | 2 | 5 |
| Staff accounts | 2 | 10 | Unlimited |
| Menu items | 50 | Unlimited | Unlimited |
| POS, cash + QR payments, receipts | ✅ | ✅ | ✅ |
| Offline sales | ✅ | ✅ | ✅ |
| Reports | Today + 7 days | Full history, exports | Full + profit, scheduled summaries |
| Inventory + recipe costing | — | ✅ | ✅ |
| Shift cash control + audit log | Basic | ✅ | ✅ |
| Owner mobile view | View only today | ✅ | ✅ + alerts |
| Online ordering link | — | ✅ | ✅ |
| Loyalty, suppliers/POs, multi-branch dashboard | — | — | ✅ (as released) |
| Support | FB group | Messenger, same-day | Priority + quarterly on-site visit |

**Why these numbers:** undercut StoreHub/Qashier/UTAK (~₱1,200–₱2,500/mo) clearly while staying above "toy" pricing. Free Starter matches Sentra/Loyverse at the top of the funnel, but limits are tight enough that a real café upgrades within a month.

### Add-ons & bundle (the edge)
| Item | Price |
|---|---|
| On-site setup + staff training (Mom) | ₱2,500 one-time (free on annual) |
| Menu encoding (we type your menu + recipes) | ₱1,500 one-time |
| **Sinop Presence**: website (menu synced from POS) + domain + Google Business Profile optimization + monthly GBP posts | **₱1,499/mo** or ₱12,000 setup + ₱799/mo |
| **Bundle: Growth + Presence** | **₱1,999/mo** (save ₱299) |
| Hardware sourcing (tablet + 58mm BT printer + cash drawer) | At cost + ₱1,000 handling. Don't stock inventory |

### Founding 20 offer (first 20 customers)
- **Growth + Presence bundle at ₱999/mo, locked for 24 months** (normally ₱1,999)
- Free on-site setup, menu encoding, and website build (₱16,000+ value)
- In exchange: weekly 10-minute feedback call for the first 8 weeks, permission to use as a case study (photo + video testimonial), and a Google review.
- 30-day money-back guarantee, no lock-in.
- "Founding Member" badge on their website footer and a printed counter sticker.

**Math check:** 20 × ₱999 = ₱19,980/mo MRR. That doesn't pay the bills, and it isn't meant to; these customers are your sales team. Real target: **50 paying by month 6 (~₱60k MRR), 150 by month 12 (~₱200k MRR)**, with Presence attach rate ≥ 40%.

---

## 6. 90-day roadmap

Start **Mon 2027-01-04**. Assumes Sayu full-time ~30 h/week on Sinop alongside client work. If less, stretch, don't cut tests or tenant isolation.

| Wk | Dates | Product / engineering | Business / GTM |
|---|---|---|---|
| 0 | Dec 15–Jan 3 | Brand (Step 3), marketing site (Step 4), POS design system (Step 5), deck (Step 6). Hotfix 3rd Space security issues. | Register DTI business name. List 60 target cafés in Nueva Ecija/Tarlac/Pampanga. |
| 1 | Jan 4 | New app skeleton: `(marketing)`, `(pos)`, `(admin)`, `(owner)` route groups; NextAuth v5; Tenant→Branch→Register models; tenant-scoping helper + isolation tests | Open BIR registration of the business, bank + GCash business account |
| 2 | Jan 11 | Signup + onboarding wizard (business profile, TIN, VAT status, first branch, **brand theme: logo + color**, see `07-payments-billing-playstore.md` §2); staff + PIN login; roles | Mom: visit 10 cafés, "free coffee audit" chats, no selling yet |
| 3 | Jan 18 | Menu management: categories, items, option groups (port), image upload (R2, auth'd) | Collect 5 real menus + pains; record objections |
| 4 | Jan 25 | **Cashier screen v1**: grid, cart, modifiers, discounts incl. SC/PWD, cash tender | Post 3 FB/TikTok "building in public" videos |
| 5 | Feb 1 | Payments: QR + ref no., split tender, gateway-ready payment record (`07` §4); sequential invoice numbers; receipt + kitchen ticket print (port escpos) | Line up **3 pilot cafés** (incl. 3rd Space) |
| 6 | Feb 8 | Shifts (port): open/close, paid-in/out, variance; void/refund with PIN; audit log | Pilot #1 install (3rd Space) |
| 7 | Feb 15 | Reports v1: today dashboard, daily close (X/Z-style), sales by item/hour/staff, CSV | Pilot #2, #3 install; daily check-ins |
| 8 | Feb 22 | **Offline queue** (PWA, IndexedDB, sync) + offline printing | Fix pilot bugs. Founding offer page live |
| 9 | Mar 1 | Inventory: stock items, stock in/adjust/waste, low-stock | Founding 20 push: Mom door-to-door + FB ads ₱5k |
| 10 | Mar 8 | Recipes → auto-deduct + cost/margin per item | Target 8 founding signed |
| 11 | Mar 15 | Owner mobile view; online ordering link (port 3rd Space order flow, tenant-safe) | Presence bundle: build websites for founders (template) |
| 12 | Mar 22 | Billing (manual invoices + GCash/PayMongo link), super-admin console, backups, Sentry | Target 14 founding signed |
| 13 | Mar 29 | Hardening: load test, security review, tenant isolation tests, onboarding polish | **Day 90: 20 founding customers live**. Collect 5 video testimonials |

**Kill/continue checkpoint (Day 90):** If fewer than 8 paying founders and fewer than 3 who'd be "very disappointed" without Sinop, pause new features and talk to 20 more owners. Pivot the pitch (e.g. lead with Presence) before writing more code.

---

## 7. Legal & admin checklist

### Business registration
- [ ] **Now (fast):** DTI business name registration in Mom's or Sayu's name (sole proprietorship), ~₱530 for city/municipal scope / ~₱2,030 for national scope (incl. ₱30 doc stamp; pick national since you'll sell beyond one town).
- [ ] Barangay clearance → Mayor's/Business permit (LGU).
- [ ] BIR registration (Form 1901), get COR (Form 2303), books of accounts, register invoices. Choose **8% flat income tax** option if eligible (gross < ₱3M).
- [ ] **By month 6 (before BIR accreditation & bigger deals):** convert to **SEC corporation** (Sayu + Mom as incorporators; OPC if one owner). Gives liability protection and is expected by accreditation and B2B buyers. Get a cap table and founders' agreement in writing even between mother and child (who owns what, decides what, gets paid what).
- [ ] Trademark the final name at **IPOPHL** (Class 9 software + Class 42 SaaS), ~₱3–5k per class. Search before finalizing the name.
- [ ] Domain + FB page + TikTok handle reserved with the same name.

### Taxes
- [ ] Monthly/quarterly percentage tax or VAT (if >₱3M gross), quarterly income tax.
- [ ] Hire a freelance bookkeeper/CPA (~₱3–5k/mo). Worth it from month 1.

### BIR software accreditation (as a POS provider)
- [ ] Read the current BIR issuances on sales-machine accreditation (an RMO on sales machine accreditation & registration was issued Aug 2026), RR 7-2024 / RR 11-2024 (invoicing), RR 26-2025 (e-invoicing deadline moved to **31 Dec 2026** for covered taxpayers).
- [ ] Build to spec first (sequential invoice numbers, e-journal, X/Z readings, grand total, reprint/void marks, SC/PWD handling).
- [ ] Apply after SEC registration (month 6–9); budget 3–6 months.
- [ ] Prepare to help customers file their **Permit to Use (PTU)** per machine. That's a sellable service.
- [ ] Get a **tax lawyer/CPA consult (~₱5–10k)** before applying. Rules changed a lot in 2024–2026.

### Data privacy (RA 10173)
- [ ] Appoint a Data Protection Officer (Sayu), register with **NPC** if thresholds apply (≥250 employees or ≥1,000 sensitive records). Likely not required at first, but document the assessment.
- [ ] Privacy policy + terms of service on the website.
- [ ] **Data Processing Agreement** template for merchants (they're controllers of their customers' data, we're the processor).
- [ ] Security basics: encryption in transit, hashed passwords/PINs, access logs, breach-notification plan (72 hours to NPC).
- [ ] Data retention + export on request (merchant can export all their data and leave).

### Contracts
- [ ] Subscription terms (SLA, uptime best-effort, refund policy, data ownership = merchant).
- [ ] Founding customer agreement (price lock, testimonial consent).

---

## 8. Go-to-market

### Pilots (weeks 5–8)
1. **3rd Space** (existing relationship): migrate them, measure before/after (cash variance, time-to-close, online orders).
2. Two more cafés within 30 min drive. Pick owners who complain loudly; they give the best feedback.

### Mom-led field sales (the core channel)
- Walk-in script: *"Libre po ba kayong i-check namin yung Google Maps listing ninyo?"* Open with free value, not a POS pitch.
- Leave-behind: printed one-page "Sinop Café Health Check" showing their Google rating, missing info and website status.
- Target: 10 visits/week → 3 demos → 1 close (~10% visit-to-close). Track in a Google Sheet.
- Demo kit: tablet + Bluetooth printer + a demo café account with realistic data.

### Content (Facebook + TikTok), 3–4 posts/week
Pillars:
1. **"Kuwentas ng kape"**: real café math (cost of a latte, margin of milk tea, why your cash is short). Educational and shareable.
2. **Founder story**: mother-and-child building a Pinoy POS in Nueva Ecija. Authentic and memorable. Mom on camera.
3. **Before/after**: pilot café notebook vs Sinop dashboard; Google Maps listing before/after.
4. **Quick tips**: "3 settings sa Google Business para lumabas ka sa 'coffee near me'".

Paid: ₱5–10k/month FB ads geo-targeted 30 km, audience = page admins of local businesses / interests in "coffee shop owner", lead form → Messenger.

### Partnerships
- **Coffee bean / dairy / packaging suppliers** in Central Luzon: they visit every café. Referral fee ₱500/signup or 10% first year.
- **Barista training schools & café-setup consultants**: they recommend tools to new owners at day 0.
- **Accountants/bookkeepers** for small businesses: they hate notebooks. Give them a free accountant login + referral fee.
- **LGU / DTI Negosyo Centers**: free MSME digitalization talks, which build trust and collect leads.
- **PayMongo / Maya partner programs** (v2): co-marketing for QR Ph.

### Referral
Each customer gets 1 month free per referred paying customer. Founding members get 2 months.

### Funnel targets (month 1–6)
Visits/leads 400 → demos 100 → paid 50. CAC target < ₱3,000. Payback < 4 months.

---

## 9. Risks & what NOT to build yet

### Risks
| Risk | Severity | Mitigation |
|---|---|---|
| **No BIR accreditation** blocks VAT-registered and audit-conscious buyers | High | Target non-VAT micro businesses first; disclaimers on receipts; build to spec; apply by month 6–9; be upfront in sales |
| **Solo engineer bus factor**: Sayu sick or busy with clients = no fixes | High | Ruthless scope, automated tests, error monitoring, documented runbooks; keep client work at ≤50% |
| Data loss / downtime during service = existential trust damage | High | Offline mode, daily backups, restore drill monthly, status page |
| Tenant data leak (see audit) | High | Isolation helper + tests before second tenant; security review before launch |
| Free Starter attracts non-paying users who need support | Med | Support for Starter = FB group only; tight limits |
| Competing on price with funded players | Med | Compete on bundle + service; don't race to ₱0 |
| Mom's time is the bottleneck for sales and support | Med | Scripts, recorded training videos, FB group; hire part-time onboarding staff at ~40 customers |
| Hardware support requests ("printer ayaw gumana") | Med | Certified hardware list only; don't sell hardware |
| Mixing family and business | Med | Written founders' agreement, separate bank account, monthly business meeting |

### Do NOT build yet
- ❌ Native iOS/Android apps (PWA first)
- ❌ Direct Grab/foodpanda API integrations
- ❌ Card terminal integration / your own payment processing (don't hold merchant money)
- ❌ Clinics/salons features (appointments, patient records)
- ❌ Full accounting / payroll (export to accountant instead)
- ❌ Franchise/HQ features, central kitchen, multi-currency
- ❌ "AI-powered" anything beyond the daily summary and menu import
- ❌ Hardware inventory/reselling
- ❌ A second product line before 50 paying customers

### Where the original idea is weak (and the better option)
1. **"Any business that needs a POS"**: too broad. Own **cafés in Central Luzon** first; retail second. Breadth kills a solo dev.
2. **"BIR-accredited" parity with Sentra on day 1**: not realistic. Make "set up for you + gets you customers" the promise instead.
3. **Free tier as main hook**: Sentra and Loyverse already own "free". Our hook is the **free Google Maps health check** + founding price.
4. **Building on the 3rd Space codebase as-is**: see audit. Port logic into a clean structure; don't extend the 19k-line file.
5. **The bundle could be the real business.** If POS sales are slow but Presence sells, that's a valid company too. Track both separately.
