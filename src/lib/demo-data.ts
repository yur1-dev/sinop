// Realistic sample data for the design-system demos (/design, /demo/*).
// A fictional café: "Kape ni Ate", Cabanatuan. Not real sales.
import type { MenuItem, OptionGroup, StockItem } from "@/types/pos";

export const DEMO_SHOP = { name: "Kape ni Ate", branch: "Main branch", city: "Cabanatuan City", cashier: "Joy" };

export const CATEGORIES = ["All", "Coffee", "Non-coffee", "Bakery", "Meals"] as const;

export const OPTION_GROUPS: Record<string, OptionGroup> = {
  size: {
    id: "size",
    name: "Size",
    type: "single",
    required: true,
    choices: [
      { id: "reg", label: "Regular 12oz", price: 0 },
      { id: "lg", label: "Large 16oz", price: 2000 },
    ],
  },
  temp: {
    id: "temp",
    name: "Hot or iced",
    type: "single",
    required: true,
    choices: [
      { id: "iced", label: "Iced", price: 0 },
      { id: "hot", label: "Hot", price: 0 },
    ],
  },
  milk: {
    id: "milk",
    name: "Milk",
    type: "single",
    required: false,
    choices: [
      { id: "fresh", label: "Fresh milk", price: 0 },
      { id: "oat", label: "Oat milk", price: 2500 },
    ],
  },
  sugar: {
    id: "sugar",
    name: "Sugar level",
    type: "single",
    required: false,
    choices: [
      { id: "100", label: "100%", price: 0 },
      { id: "50", label: "50% · less sweet", price: 0 },
      { id: "0", label: "No sugar", price: 0 },
    ],
  },
  addons: {
    id: "addons",
    name: "Add-ons",
    type: "multi",
    required: false,
    max: 3,
    choices: [
      { id: "shot", label: "Extra shot", price: 3000 },
      { id: "cream", label: "Sea-salt cream", price: 2500 },
      { id: "pearls", label: "Pearls", price: 2000 },
    ],
  },
};

const drink = ["size", "temp", "milk", "sugar", "addons"];

export const MENU: MenuItem[] = [
  { id: "m1", name: "Spanish Latte", category: "Coffee", price: 16000, cost: 5200, swatch: "#c9a27a", available: true, optionGroups: drink },
  { id: "m2", name: "Americano", category: "Coffee", price: 12000, cost: 2800, swatch: "#5a3b26", available: true, optionGroups: ["size", "temp", "addons"] },
  { id: "m3", name: "Café Latte", category: "Coffee", price: 14500, cost: 4400, swatch: "#d9b48f", available: true, optionGroups: drink },
  { id: "m4", name: "Iced Mocha", category: "Coffee", price: 16500, cost: 5600, swatch: "#7a4a2e", available: true, optionGroups: drink },
  { id: "m5", name: "Cold Brew", category: "Coffee", price: 15000, cost: 3900, swatch: "#3d2a1d", available: true, optionGroups: ["size", "sugar"] },
  { id: "m6", name: "Sea-salt Latte", category: "Coffee", price: 17500, cost: 5900, swatch: "#e6d3bd", available: true, stockLow: true, optionGroups: drink },
  { id: "m7", name: "Matcha Latte", category: "Non-coffee", price: 17000, cost: 6100, swatch: "#9cc47a", available: true, optionGroups: drink },
  { id: "m8", name: "Ube Latte", category: "Non-coffee", price: 16000, cost: 5000, swatch: "#8b6bd6", available: true, optionGroups: drink },
  { id: "m9", name: "Calamansi Soda", category: "Non-coffee", price: 11000, cost: 2200, swatch: "#d8f36a", available: true, optionGroups: ["size", "sugar"] },
  { id: "m10", name: "Hot Tsokolate", category: "Non-coffee", price: 13000, cost: 3800, swatch: "#6b3b22", available: false, optionGroups: ["size"] },
  { id: "m11", name: "Ube Cheese Pandesal", category: "Bakery", price: 6500, cost: 2100, swatch: "#a58be8", available: true },
  { id: "m12", name: "Ensaymada", category: "Bakery", price: 8500, cost: 2600, swatch: "#f0c27a", available: true },
  { id: "m13", name: "Butter Croissant", category: "Bakery", price: 9500, cost: 3800, swatch: "#e0a458", available: true, stockLow: true },
  { id: "m14", name: "Banana Bread", category: "Bakery", price: 7500, cost: 2000, swatch: "#b07a45", available: true },
  { id: "m15", name: "Tapsilog", category: "Meals", price: 18500, cost: 7800, swatch: "#b5523b", available: true },
  { id: "m16", name: "Chicken Pesto Pasta", category: "Meals", price: 22000, cost: 8600, swatch: "#7ea04d", available: true },
];

export const STOCK: StockItem[] = [
  { id: "s1", name: "Espresso beans (house blend)", unit: "g", onHand: 1850, reorderAt: 2000, par: 6000, unitCost: 120, category: "Coffee", usedToday: 1240 },
  { id: "s2", name: "Fresh milk", unit: "ml", onHand: 14200, reorderAt: 6000, par: 20000, unitCost: 10, category: "Dairy", usedToday: 9800 },
  { id: "s3", name: "Oat milk", unit: "ml", onHand: 900, reorderAt: 2000, par: 6000, unitCost: 22, category: "Dairy", usedToday: 1400 },
  { id: "s4", name: "Condensed milk", unit: "ml", onHand: 4200, reorderAt: 1500, par: 5000, unitCost: 14, category: "Dairy", usedToday: 980 },
  { id: "s5", name: "Sea-salt cream base", unit: "ml", onHand: 600, reorderAt: 800, par: 2500, unitCost: 30, category: "Dairy", usedToday: 520 },
  { id: "s6", name: "Matcha powder", unit: "g", onHand: 640, reorderAt: 300, par: 1000, unitCost: 260, category: "Syrup", usedToday: 90 },
  { id: "s7", name: "Ube halaya", unit: "g", onHand: 2100, reorderAt: 800, par: 3000, unitCost: 45, category: "Syrup", usedToday: 340 },
  { id: "s8", name: "Croissant (frozen)", unit: "pcs", onHand: 6, reorderAt: 10, par: 40, unitCost: 3200, category: "Bakery", usedToday: 18 },
  { id: "s9", name: "Pandesal dough", unit: "pcs", onHand: 48, reorderAt: 20, par: 80, unitCost: 900, category: "Bakery", usedToday: 32 },
  { id: "s10", name: "16oz cups + lids", unit: "pcs", onHand: 320, reorderAt: 150, par: 500, unitCost: 650, category: "Packaging", usedToday: 96 },
];

/** Hourly net sales today (centavos), 7 AM → 9 PM. Last hour partial. */
export const HOURLY = [
  ["7AM", 82000], ["8AM", 164000], ["9AM", 211000], ["10AM", 142000], ["11AM", 118000],
  ["12PM", 196000], ["1PM", 172000], ["2PM", 98000], ["3PM", 154000], ["4PM", 188000],
  ["5PM", 131000], ["6PM", 86000], // sums to KPIS.netSales and PAYMENT_MIX
] as const;

export const TOP_ITEMS = [
  { name: "Spanish Latte", qty: 46, sales: 782000 },
  { name: "Iced Mocha", qty: 31, sales: 527500 },
  { name: "Ube Cheese Pandesal", qty: 58, sales: 377000 },
  { name: "Matcha Latte", qty: 19, sales: 340000 },
  { name: "Americano", qty: 24, sales: 302000 },
];

export const PAYMENT_MIX = [
  { method: "Cash", amount: 921000 },
  { method: "GCash", amount: 694000 },
  { method: "Maya", amount: 127000 },
] as const;

export const KPIS = {
  netSales: 1742000,
  netSalesPrev: 1549000,
  orders: 124,
  ordersPrev: 118,
  avgTicket: 14048,
  avgTicketPrev: 13127,
  grossMargin: 0.664,
  voids: 1,
  cashVariance: 0,
};

export const ALERTS = [
  { kind: "warning" as const, title: "Oat milk is low", body: "900 ml left. Usually lasts until 3 PM.", time: "2:41 PM" },
  { kind: "danger" as const, title: "1 void: Iced Mocha ₱165", body: "By Joy · reason: wrong order · approved by Mark", time: "1:12 PM" },
  { kind: "success" as const, title: "Shift 1 closed, sakto ang kaha", body: "₱0.00 variance · ₱9,210 cash counted", time: "12:00 PM" },
];
