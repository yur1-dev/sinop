// Domain types for the Sinop POS UI. Money is ALWAYS integer centavos (₱1.00 = 100).

export type Centavos = number;

export type OptionChoice = { id: string; label: string; price: Centavos };
export type OptionGroup = {
  id: string;
  name: string;
  type: "single" | "multi";
  required: boolean;
  max?: number;
  choices: OptionChoice[];
};

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: Centavos;
  cost?: Centavos;
  /** CSS color used for the placeholder thumbnail until real photos exist */
  swatch: string;
  /** Real photo, when the owner uploaded one. */
  imageUrl?: string;
  available: boolean;
  stockLow?: boolean;
  optionGroups?: string[]; // ids into OPTION_GROUPS
};

export type CartLine = {
  key: string; // item id + chosen options hash
  item: MenuItem;
  qty: number;
  choices: OptionChoice[];
  note?: string;
};

export type OrderType = "dine-in" | "takeout" | "delivery";
export type PaymentMethod = "cash" | "gcash" | "maya";

export type DiscountKind = "none" | "sc" | "pwd" | "promo10" | "voucher";

export type StockItem = {
  id: string;
  name: string;
  unit: "g" | "ml" | "pcs";
  onHand: number;
  reorderAt: number;
  par: number; // target level after restock
  unitCost: Centavos; // per unit
  category: "Coffee" | "Dairy" | "Syrup" | "Bakery" | "Packaging";
  usedToday: number;
};

// ---------- Register (Phase 3): what the browser sends and what the server returns ----------

export type PlaceOrderInput = {
  /** Random id made by the browser per order. A retry or double-tap with the same id returns the same order. */
  clientId: string;
  orderType: OrderType;
  table: string;
  /** voucher: the code goes in `idNo` (the server looks it up and decides the amount). */
  discount: { kind: DiscountKind; idNo: string; holder: string };
  lines: { itemId: string; qty: number; choiceIds: string[] }[];
  payment: { method: PaymentMethod; /** centavos, cash only */ tendered: number; /** GCash/Maya reference */ ref: string };
  /** ISO time of the sale when it was rung up offline and sent later. */
  soldAt?: string;
};

/** Everything a receipt or kitchen ticket needs, frozen at the moment of sale. Plain JSON. */
export type ReceiptData = {
  receiptNo: string;
  when: string; // ISO
  business: { name: string; tin: string; address: string; phone: string; vatRegistered: boolean };
  branch: string;
  register: string;
  cashier: string;
  orderType: OrderType;
  table: string;
  lines: { qty: number; name: string; choices: string[]; total: Centavos }[];
  subtotal: Centavos;
  discount: { kind: DiscountKind; amount: Centavos; idNo: string; holder: string };
  total: Centavos;
  payment: { method: PaymentMethod; tendered: Centavos; change: Centavos; ref: string };
  /** Rung up offline: a temporary slip. The official receipt number is issued when it syncs. */
  provisional?: boolean;
};

export type PlaceOrderResult = { ok: true; receipt: ReceiptData } | { ok: false; error: string };
