// Single source of truth for marketing copy that appears in more than one place.
// TODO before launch: replace the contact placeholders below with real ones.

export const siteConfig = {
  name: "Sinop",
  tagline: "Masinop na negosyo, simula ngayon.",
  description:
    "Sinop is the POS, inventory and online-presence system for Philippine small businesses — set up for you, in person, in one day. Free to start.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://sinop.ph",
  locale: "en_PH",
  contact: {
    // TODO: real values
    email: "hello@sinop.ph",
    phone: "+63 900 000 0000",
    messenger: "https://m.me/sinop.ph",
    area: "Tarlac · Nueva Ecija · Pampanga · Bulacan · Pangasinan",
  },
  nav: [
    { label: "Features", href: "#features" },
    { label: "Para kanino", href: "#who" },
    { label: "Pricing", href: "#pricing" },
    { label: "Bundle", href: "#bundle" },
    { label: "FAQ", href: "#faq" },
  ],
} as const;

export type Plan = {
  id: "starter" | "growth" | "pro";
  name: string;
  monthly: number; // PHP per branch per month
  weekly?: number; // PHP per week, Growth only (set up by hand, billed week by week)
  blurb: string;
  cta: string;
  featured?: boolean;
  features: string[];
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    monthly: 0,
    blurb: "For trying it out or a small kiosk.",
    cta: "Start free",
    features: [
      "1 register, 2 staff",
      "Up to 50 menu items",
      "Cash + GCash/Maya QR payments",
      "Thermal receipts & kitchen tickets",
      "Offline selling",
      "Today + 7-day reports",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    monthly: 799,
    weekly: 249,
    blurb: "Everything a busy shop needs.",
    cta: "Book a setup visit",
    featured: true,
    features: [
      "2 registers, 10 staff",
      "Unlimited items & full history",
      "Inventory with recipe costing",
      "Shift cash control + audit log",
      "Owner mobile view",
      "Online ordering link + QR",
      "Messenger support, same day",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 1499,
    blurb: "For growing and multi-branch shops.",
    cta: "Talk to us",
    features: [
      "5 registers, unlimited staff",
      "Profit reports & scheduled summaries",
      "Low-stock and void alerts",
      "Loyalty, suppliers & POs (as released)",
      "Multi-branch dashboard",
      "Priority support + quarterly visit",
    ],
  },
];

export const faqs: { q: string; a: string }[] = [
  {
    q: "BIR-accredited na ba ang Sinop?",
    a: "Not yet, and we'd rather be upfront about it. Sinop is built to BIR's receipt rules (sequential invoice numbers, X/Z readings, e-journal, SC/PWD handling), and we're applying for accreditation. Until then, receipts are marked as not valid for claim of input tax, which works for most non-VAT small businesses that still use their BIR-registered invoice booklets. We'll tell you honestly if your business needs an accredited POS today.",
  },
  {
    q: "Gagana ba kahit mawalan ng internet?",
    a: "Yes. The cashier keeps selling and printing receipts offline, and everything syncs once you're back online. Cash sales work fully offline; QR payments need a connection to confirm.",
  },
  {
    q: "Anong hardware ang kailangan?",
    a: "Any recent Android tablet or iPad and a 58mm or 80mm Bluetooth/USB thermal printer. A cash drawer is optional. We'll recommend models that work, and can source them for you at cost.",
  },
  {
    q: "Who sets it up?",
    a: "We do, in person. We visit your shop, encode your menu and recipes, connect the printer, and train your staff, usually in one day. Within Central Luzon, setup is free on yearly plans.",
  },
  {
    q: "Can I accept GCash and Maya?",
    a: "Yes. Show your QR, record the reference number, and it's tracked separately in your reports. Automatic QR Ph confirmation is coming next.",
  },
  {
    q: "What's included in the website bundle?",
    a: "A fast website for your shop with your menu synced from the POS, your own domain, Google Business Profile setup and optimization so you show up when people search near you, an online ordering link, and monthly Google posts.",
  },
  {
    q: "May contract ba?",
    a: "No lock-in. Pay weekly (Growth only), monthly or yearly, and cancel anytime. Your data is yours, and you can export it anytime. Yearly plans get two months free.",
  },
  {
    q: "Paano kung may problema?",
    a: "Message us on Messenger and a real person answers, same day on Growth and Pro. If you're nearby and it can't be fixed remotely, we'll drop by.",
  },
];
