# Brand guide: Sinop (recommended name)

_v1 · 2026-12-15 · Open `brand/brand-kit.html` in a browser to see everything together._

---

## 1. Name

### Shortlist (checked Dec 2026: web search for PH POS/software conflicts only. **Still check IPOPHL, DTI and domains before committing**)

| Name | Meaning | English ear | Taglish ear | Conflict check | Verdict |
|---|---|---|---|---|---|
| **Sinop** | From *masinop*: careful, orderly, thrifty with resources | "SEE-nop": short, techy, ownable | Instantly reads as *masinop na negosyo* | None found in PH software | ⭐ **Recommended** |
| Ayos | "Okay / fixed / in order" (*Ayos na!*) | "AH-yos": easy | Warmest, most conversational | None found, but very common word → weak trademark | Strong backup |
| Linaw | Clarity (*malinaw ang benta*) | "lee-NOW": English speakers stumble | Nice, a bit poetic | None found | Good for an analytics product, not a POS |
| Bilang | Count / number | "BEE-lang": fine | Literal, a bit school-like | None found | Functional but flat |
| Hapag | Dining table | "HA-pag": OK | Beautiful for F&B | None found | Locks us into food; bad for retail expansion |
| Lore (working) | Story / knowledge | Clean, premium | No meaning to most owners | None found | Fine but forgettable, no local hook |
| ~~Suki~~ | Loyal customer | n/a | Perfect meaning | **Taken**: "Suki" PH small-business tracker app | ✗ |
| ~~Kaha~~ | Cash register / till | n/a | Perfect meaning | Too close to **KaHero POS** | ✗ |

### Why Sinop
- **The value prop is in the word.** *Masinop* is what every owner wants to be: no leakage, no waste, every centavo accounted for. Mom's pitch writes itself: *"Para masinop ang negosyo ninyo."*
- **Premium in English, warm in Filipino.** Five letters, two syllables, no awkward spelling; works on an App Store tile.
- **Distinctive** (not a common everyday word like *ayos*), so a trademark is easier to defend.
- **Watch-outs:** Sinop is also a city in Turkey (irrelevant locally). Some English speakers may read "sin-op"; the lowercase wordmark and "SEE-nop" in early videos fix that.

**Taglines**
- EN: **"Run a tidier business."** / "POS, inventory and your online presence, set up for you."
- Taglish: **"Masinop na negosyo, simula ngayon."** / "Ayos ang benta, ayos ang stock, ayos ang online."

**Domain to try (in order):** sinop.ph → getsinop.com → sinop.app → usesinop.com

> Code note: rename `Tenant.themeColor` default and the `package.json` name once the name is final.

---

## 2. Logo — 3 directions

All files are in `brand/logos/<direction>/`: `icon-light.svg`, `icon-dark.svg`, `wordmark-light.svg`, `wordmark-dark.svg`, `lockup-light.svg`, `lockup-dark.svg`. The wordmark is outlined from **Instrument Sans SemiBold** with −3% tracking, so no font is needed to render it.

| Direction | Idea | Icon | Strength | Weakness |
|---|---|---|---|---|
| **1 · Tuldok** ⭐ | *Tuldok* = dot / period. The **i's dot is a pandan/mint coin**: the tiny detail that's "accounted for". The period also means *tapos na, balanced na*: shift closed, cash matches. | Ring (the "o" / a coin / the counter) + one orbiting mint dot (live sales) | Minimal, premium, matches the Sutéra editorial reference; the dot becomes a system-wide motif (live indicator, bullet, loader) | Simple marks need consistent use to feel ownable |
| 2 · Bilang | Tally marks that rise into a bar chart. Counting by hand → counting automatically. | Three ink bars + one taller mint bar | Instantly says "sales going up" | Generic "analytics" look; many fintechs use bars |
| 3 · Banig | Woven mat / menu grid: 2×2 tiles (the POS item grid) with one "bitten" accent tile. | Grid of tiles, one leaf-shaped | Ties to the product UI; Filipino craft story | Busy at 16px favicon size; grids feel like Microsoft/Square |

**Avoid:** any S-wave mark. Sentra POS uses a navy S-wave tile, and we must look nothing like it.

### Logo rules (Direction 1)
- Clear space = height of the "o" on all sides. Minimum size: wordmark 72px wide, icon 16px.
- Dot is **pandan `#0F7A65`** on light backgrounds and **mint `#5EE6C3`** on dark. Never another color.
- Never stretch, outline, add shadows, or put the wordmark on busy photos. Use a solid paper/ink panel.
- Favicon / app icon = `icon-light.svg` (ink tile). Use `icon-dark.svg` on dark UI only.

---

## 3. Color

Base is **paper and ink with lots of whitespace**. Color is used like seasoning.

| Token | Hex | Use |
|---|---|---|
| Ink | `#0E1116` | Text, primary dark surfaces, icon tile |
| Ink 2 | `#2A313B` | Secondary text on light |
| Muted | `#5B6470` | Body secondary, captions (AA on white) |
| Line | `#E4E8E6` | Hairlines, borders, grid lines |
| Mist | `#F5F7F6` | Section backgrounds, cards |
| Paper | `#FFFFFF` | Base |
| **Pandan 600** | `#0F7A65` | **Primary**: buttons, links, focus rings, positive numbers (5.3:1 on white ✓) |
| Pandan 50 | `#E8F7F2` | Tinted backgrounds, selected rows |
| Mint | `#5EE6C3` | Accent on dark, live dot, gradient glow. **Never text on white** |
| Calamansi | `#D8F36A` | Highlight chip / marker. **Max one per screen** |
| Sinag | `#F2865E` | Warm accent in illustrations, "new" badges |
| Ube | `#6E5AE6` | Second chart series only |
| Warning | `#E8A13A` | Low stock, pending |
| Danger | `#E5484D` | Voids, errors, cash short |
| Night | `#0A0E13` | Dark mode base (owner app, deck) |

**Gradients:** *Umaga* (light hero) `#E9FBF5 → #F4F9E3 → #FFF` at 160°. *Gabi* (dark) has soft mint + ube radial glows on Night. Gradients go behind content, never inside buttons.

**Ratio:** ~80% paper/mist, 15% ink, 5% pandan/mint/calamansi.

---

## 4. Typography (Google Fonts)

| Role | Font | Settings |
|---|---|---|
| Display / headlines | **Instrument Sans** 500–600 | Tracking −0.03em, line-height 1.0–1.05, sentence case |
| Accent words | **Instrument Serif** *Italic* | One or two words per headline max, e.g. "Set up *for you*." |
| UI / body | **Inter** 400–600 | `font-feature-settings: "tnum", "cv11"` for prices; 16px body, 1.55 line-height |
| Labels, receipts, codes | **JetBrains Mono** 500 | Uppercase, +0.08em tracking, 11–12px: `[ INVENTORY ]` labels from the Sutéra reference |

```html
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
```
In Next.js use `next/font/google` with the same families.

---

## 5. Voice & tone

**Sinop sounds like a calm, competent ate/kuya who knows business, not a tech bro and not a bank.**

| We are | We are not |
|---|---|
| Warm, plain, encouraging | Cutesy, meme-heavy |
| Specific (₱, minutes, steps) | Vague ("revolutionize", "leverage") |
| Taglish where it's natural | Forced Tagalog or deep Filipino |
| Honest about limits | Over-promising (no "100% BIR-ready" until it is) |

**Rules**
1. **One idea per sentence.** Short words. Read it out loud like Mom would say it to a café owner.
2. **Lead with the owner's outcome**, then the feature: "Alam mo agad kung kulang ang kaha." Not: "Real-time cash variance tracking."
3. **Taglish ratio:** marketing ~30–50% Filipino; UI mostly English with Filipino where clearer ("Bayad na", "Sukli"). Offer a full English/Taglish UI toggle.
4. **Numbers are peso-first**: `₱1,250.00`, not `PHP 1250`. Times as `8:30 PM`.
5. **Use "kayo/ninyo/po"** in sales and support (respectful), "ka/mo" in social content (friendly).
6. **Errors don't blame:** "Hindi pa naka-connect ang printer. I-on muna, then try ulit." Not: "Printer error 0x03."

**Examples**
| Situation | ✅ Say | ❌ Don't |
|---|---|---|
| Hero | "Masinop na negosyo, simula ngayon." | "The AI-powered next-gen POS platform." |
| Feature | "Bawat benta, bawas agad sa stock. Wala nang 'ay, ubos na pala ang oat milk.'" | "Automated recipe-based inventory depletion." |
| CTA | "Book a free setup visit" / "Pa-demo po" | "Request enterprise consultation" |
| Empty state | "Wala pang benta today. Unang order, tara!" | "No data available." |
| Offline | "Offline ka, pero tuloy ang benta. Isi-sync namin pag may internet na." | "Network error. Retry." |
| Shift close | "Sakto ang kaha. ₱0.00 variance. 👏" | "Reconciliation complete." |

---

## 6. Motion
- Ease `cubic-bezier(0.22, 1, 0.36, 1)`, 160/280/600 ms. Fade + 8–16px rise on scroll reveal; no bounces.
- **The live dot** pulses (scale 1 → 1.6, opacity 0.6 → 0, 2s) only on real-time data.
- Respect `prefers-reduced-motion`.

## 7. Files
```
brand/
  README.md          ← this guide
  brand-kit.html     ← visual brand kit (open in browser)
  tokens.css         ← CSS variables (colors, type, radius, motion)
  logos/1-tuldok/    ← recommended
  logos/2-bilang/
  logos/3-banig/
```
