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

export type DiscountKind = "none" | "sc" | "pwd" | "promo10";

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
