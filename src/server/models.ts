import mongoose, { Schema, type Connection, type Model, type Types } from "mongoose";
import { sinopConnection } from "./db";

const { ObjectId } = Schema.Types;

/**
 * Tenant guard: every query on a tenant-owned collection MUST filter by businessId.
 * A missing filter throws instead of silently reading or changing another business's data.
 */
const GUARDED_OPS = [
  "find",
  "findOne",
  "countDocuments",
  "updateOne",
  "updateMany",
  "deleteOne",
  "deleteMany",
  "findOneAndUpdate",
  "findOneAndDelete",
  "findOneAndReplace",
  "replaceOne",
  "distinct",
] as const;

export function tenantGuard(schema: Schema) {
  for (const op of GUARDED_OPS) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (schema as any).pre(op, function (this: mongoose.Query<unknown, unknown>) {
      const f = this.getFilter() as Record<string, unknown>;
      if (!f || f.businessId === undefined || f.businessId === null) {
        throw new Error(`Tenant guard: ${op} on ${this.model?.modelName} without businessId`);
      }
    });
  }
  schema.pre("aggregate", function () {
    const first = this.pipeline()[0] as { $match?: Record<string, unknown> } | undefined;
    if (!first?.$match?.businessId) throw new Error("Tenant guard: aggregate must start with $match on businessId");
  });
}

// ---------- Not tenant-guarded (looked up globally by design) ----------

const BusinessSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, maxlength: 48 },
    plan: { type: String, enum: ["starter", "growth", "pro"], default: "starter" },
    billingPeriod: { type: String, enum: ["weekly", "monthly", "yearly"], default: "monthly" },
    status: { type: String, enum: ["active", "suspended"], default: "active" },
    /** End of the paid time. Empty = no end date (Starter, or set by hand). */
    paidUntil: { type: Date, default: null },
    /** Set once. A business never gets a second trial. */
    trialEndsAt: { type: Date, default: null },
    /** What the owner asked to buy; HQ confirms the payment. */
    upgradeRequest: { type: { plan: String, period: String, phone: String, ref: String, at: Date }, default: null },
    type: { type: String, default: "other", maxlength: 20 },
    profile: {
      registeredName: { type: String, default: "", maxlength: 120 },
      tin: { type: String, default: "", maxlength: 20 },
      address: { type: String, default: "", maxlength: 240 },
      vatRegistered: { type: Boolean, default: false },
      phone: { type: String, default: "", maxlength: 30 },
    },
    /** The public page at /m/{slug}. The menu is visible to every plan; taking orders needs a plan with onlineOrdering. */
    online: {
      enabled: { type: Boolean, default: false },
      /** Set once the owner saves the ordering settings; before that, ordering is on. */
      configured: { type: Boolean, default: false },
      accepting: { type: Boolean, default: true },
      pickup: { type: Boolean, default: true },
      delivery: { type: Boolean, default: false },
      deliveryFee: { type: Number, default: 0, min: 0, max: 100_000 }, // centavos
      minOrder: { type: Number, default: 0, min: 0, max: 1_000_000 }, // centavos
      note: { type: String, default: "", maxlength: 200 },
    },
    themeColor: { type: String, default: "#0F7A65", match: /^#[0-9a-fA-F]{6}$/ },
    logoUrl: { type: String, default: "" },
    logoKey: { type: String, default: "" },
    coverUrl: { type: String, default: "" },
    coverKey: { type: String, default: "" },
    tagline: { type: String, default: "", maxlength: 120 },
    hqNote: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);

/** Pictures kept in the database (logos, covers, item and profile photos). Looked up by their random key. */
const MediaSchema = new Schema({ key: { type: String, required: true, unique: true }, body: { type: Buffer, required: true } }, { timestamps: true });

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // Owners who sign in with Google have no password.
    passwordHash: { type: String, select: false },
    /** Asked before the owner can use a device that staff also use. */
    pinHash: { type: String, select: false },
    /** Hashes of the secrets kept behind a phone's fingerprint reader. Cleared when the PIN changes. */
    bioKeys: { type: [String], select: false },
    /** Google's permanent account id (the "sub" claim). Never match people by email alone. */
    googleSub: { type: String, unique: true, sparse: true, maxlength: 64 },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    businessId: { type: ObjectId, ref: "Business", required: true, index: true },
    role: { type: String, enum: ["owner", "manager"], default: "owner" },
    /** Job title shown to people, e.g. "Head barista". Access still comes from role. */
    title: { type: String, default: "", maxlength: 40 },
    avatarUrl: { type: String, default: "", maxlength: 700 },
    avatarKey: { type: String, default: "" },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

/** A person who signed in with Google but hasn't set up their business yet. Lives 30 minutes; nothing else is created until they finish. */
const GoogleSignupSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    sub: { type: String, required: true, maxlength: 64 },
    email: { type: String, required: true, lowercase: true, maxlength: 254 },
    name: { type: String, default: "", maxlength: 120 },
    picture: { type: String, default: "", maxlength: 700 },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
GoogleSignupSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Used only by the Android app's Google sign-in. Google runs in the phone's browser, so the app window has no session yet.
 * The browser leaves a one-time code here; the app trades it (plus a secret only the app holds) for a real session. Lives 2 minutes.
 */
const AppHandoffSchema = new Schema(
  {
    codeHash: { type: String, required: true, unique: true },
    challenge: { type: String, required: true, maxlength: 64 }, // sha256 of the app's secret
    userId: { type: Schema.Types.ObjectId },
    businessId: { type: Schema.Types.ObjectId },
    profile: { sub: String, email: String, name: String, picture: String }, // set when the person still has to set up a business
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);
AppHandoffSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    kind: { type: String, enum: ["user", "staff"], required: true },
    businessId: { type: ObjectId, required: true, index: true },
    userId: { type: ObjectId },
    staffId: { type: ObjectId },
    registerId: { type: ObjectId },
    /** Owner sessions on a register: back office is open until this time. */
    unlockedUntil: { type: Date },
    expiresAt: { type: Date, required: true },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "", maxlength: 300 },
  },
  { timestamps: true },
);
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const LoginAttemptSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
LoginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// ---------- Tenant-owned (guarded) ----------

const StaffSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    role: { type: String, enum: ["cashier", "manager"], default: "cashier" },
    title: { type: String, default: "", maxlength: 40 },
    pinHash: { type: String, required: true, select: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
StaffSchema.index({ businessId: 1, name: 1 }, { unique: true });
tenantGuard(StaffSchema);

const BranchSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    address: { type: String, default: "", maxlength: 240 },
  },
  { timestamps: true },
);
tenantGuard(BranchSchema);

const RegisterSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    branchId: { type: ObjectId, required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    /** Hash of the long-lived device token stored in the tablet's cookie. */
    deviceTokenHash: { type: String, default: null, select: false },
    pairedAt: { type: Date, default: null },
    lastSeenAt: { type: Date, default: null },
  },
  { timestamps: true },
);
RegisterSchema.index({ deviceTokenHash: 1 }, { sparse: true });
tenantGuard(RegisterSchema);

const AuditLogSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    actor: {
      kind: { type: String, enum: ["user", "staff", "hq", "system"], required: true },
      id: { type: String, default: "" },
      name: { type: String, default: "" },
    },
    action: { type: String, required: true, maxlength: 60 },
    target: { type: String, default: "", maxlength: 120 },
    meta: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
AuditLogSchema.index({ businessId: 1, createdAt: -1 });
tenantGuard(AuditLogSchema);

// ---------- Menu (Phase 2) ----------

const CategorySchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    sort: { type: Number, default: 0 },
  },
  { timestamps: true },
);
CategorySchema.index({ businessId: 1, name: 1 }, { unique: true });
tenantGuard(CategorySchema);

const OptionChoiceSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 40 },
    price: { type: Number, default: 0, min: 0, max: 10_000_000 }, // centavos added to the item
  },
  { _id: true },
);

/** A reusable add-on group, e.g. "Size", "Milk", "Sugar level". Attached to many items. */
const OptionGroupSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    type: { type: String, enum: ["single", "multi"], default: "single" },
    required: { type: Boolean, default: false },
    max: { type: Number, default: null, min: 1, max: 20 },
    choices: { type: [OptionChoiceSchema], default: [] },
  },
  { timestamps: true },
);
tenantGuard(OptionGroupSchema);

const ItemSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    categoryId: { type: ObjectId, default: null },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, default: "", maxlength: 200 },
    price: { type: Number, required: true, min: 0, max: 10_000_000 }, // centavos
    optionGroupIds: { type: [ObjectId], default: [] },
    image: { key: { type: String, default: "" }, url: { type: String, default: "" } },
    swatch: { type: String, default: "#E8F7F2", match: /^#[0-9a-fA-F]{6}$/ },
    /** false = sold out today (still on the menu). */
    available: { type: Boolean, default: true },
    /** false = removed from the menu (kept for old receipts and reports). */
    active: { type: Boolean, default: true },
    sort: { type: Number, default: 0 },
    /** What one unit of this item uses from stock. Growth plan. */
    recipe: { type: [{ _id: false, stockId: { type: ObjectId, required: true }, qty: { type: Number, required: true, min: 0.0001, max: 1_000_000 } }], default: [] },
  },
  { timestamps: true },
);
ItemSchema.index({ businessId: 1, active: 1, categoryId: 1, sort: 1 });
tenantGuard(ItemSchema);

// ---------- Inventory & vouchers (Phase 7) ----------

const STOCK_UNITS = ["pcs", "g", "kg", "ml", "L"] as const;
const StockItemSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    unit: { type: String, enum: STOCK_UNITS, default: "pcs" },
    /** On hand. Can go below zero when a sale uses stock that was never counted in: that is a hint to recount, not a reason to block a sale. */
    qty: { type: Number, default: 0 },
    /** Warn when on hand is at or below this. 0 = no warning. */
    lowAt: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
StockItemSchema.index({ businessId: 1, active: 1, name: 1 });
tenantGuard(StockItemSchema);

const StockMoveSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    stockId: { type: ObjectId, required: true },
    delta: { type: Number, required: true },
    reason: { type: String, enum: ["restock", "sale", "void", "waste", "count", "set"], required: true },
    ref: { type: String, default: "", maxlength: 40 },
    by: { type: String, default: "", maxlength: 80 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
StockMoveSchema.index({ businessId: 1, stockId: 1, createdAt: -1 });
tenantGuard(StockMoveSchema);

const VoucherSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    code: { type: String, required: true, uppercase: true, trim: true, match: /^[A-Z0-9-]{3,20}$/ },
    kind: { type: String, enum: ["percent", "amount"], required: true },
    /** percent: 1-100. amount: centavos. */
    value: { type: Number, required: true, min: 1, max: 10_000_000 },
    minSpend: { type: Number, default: 0, min: 0 },
    /** 0 = unlimited. */
    maxUses: { type: Number, default: 0, min: 0 },
    uses: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
VoucherSchema.index({ businessId: 1, code: 1 }, { unique: true });
tenantGuard(VoucherSchema);

// ---------- Push notifications (Phase 8) ----------

/** One phone running the Sinop app. Used to tell the owner about new online orders. */
const PushTokenSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    userId: { type: ObjectId, required: true },
    token: { type: String, required: true, unique: true, maxlength: 4096 },
    platform: { type: String, enum: ["android", "ios"], default: "android" },
  },
  { timestamps: true },
);
tenantGuard(PushTokenSchema);

// ---------- Register (Phase 3) ----------

const ActorSchema = new Schema(
  { kind: { type: String, enum: ["user", "staff"], required: true }, id: { type: String, default: "" }, name: { type: String, default: "" } },
  { _id: false },
);

/** One cash-drawer session on one register. At most one open shift per register. */
const ShiftSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    branchId: { type: ObjectId, required: true },
    registerId: { type: ObjectId, required: true },
    status: { type: String, enum: ["open", "closed"], default: "open" },
    openedBy: { type: ActorSchema, required: true },
    openedAt: { type: Date, default: Date.now },
    openingCash: { type: Number, required: true, min: 0, max: 10_000_000 }, // centavos
    closedBy: { type: ActorSchema, default: null },
    closedAt: { type: Date, default: null },
    /** Filled in at close, so the Z-reading never changes afterwards. */
    expectedCash: { type: Number, default: null },
    countedCash: { type: Number, default: null },
    summary: { type: Schema.Types.Mixed, default: null },
    /** Cash put into or taken out of the drawer during the shift (expenses, extra change). */
    moves: {
      type: [{ _id: false, type: { type: String, enum: ["in", "out"] }, amount: Number, reason: String, by: ActorSchema, approvedBy: String, at: { type: Date, default: Date.now } }],
      default: [],
    },
  },
  { timestamps: true },
);
ShiftSchema.index({ businessId: 1, registerId: 1 }, { unique: true, partialFilterExpression: { status: "open" } });
tenantGuard(ShiftSchema);

const OrderLineSchema = new Schema(
  {
    itemId: { type: ObjectId, required: true },
    name: { type: String, required: true },
    qty: { type: Number, required: true, min: 1, max: 99 },
    basePrice: { type: Number, required: true, min: 0 },
    choices: { type: [{ _id: false, choiceId: ObjectId, label: String, price: Number }], default: [] },
    unitPrice: { type: Number, required: true, min: 0 }, // base + choices, centavos
    total: { type: Number, required: true, min: 0 }, // unitPrice * qty
  },
  { _id: false },
);

/** A paid sale. Names and prices are copied in, so later menu edits never change an old receipt. */
const OrderSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    branchId: { type: ObjectId, required: true },
    registerId: { type: ObjectId, required: true },
    shiftId: { type: ObjectId, required: true },
    /** Gapless per business: 1, 2, 3 ... Shown as 00000001 on the receipt. */
    seq: { type: Number, required: true },
    clientId: { type: String, required: true, maxlength: 64 },
    status: { type: String, enum: ["paid", "voided"], default: "paid" },
    voidedAt: { type: Date },
    voidReason: { type: String, maxlength: 120 },
    voidedBy: { type: ActorSchema },
    orderType: { type: String, enum: ["dine-in", "takeout", "delivery"], required: true },
    table: { type: String, default: "", maxlength: 12 },
    lines: { type: [OrderLineSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    discount: {
      kind: { type: String, enum: ["none", "sc", "pwd", "promo10", "voucher"], default: "none" },
      amount: { type: Number, default: 0, min: 0 },
      idNo: { type: String, default: "", maxlength: 30 },
      holder: { type: String, default: "", maxlength: 60 },
    },
    /** Delivery fee, already included in total. Online orders only. */
    fee: { type: Number, default: 0, min: 0 },
    onlineOrderId: { type: ObjectId, default: null },
    total: { type: Number, required: true, min: 0 },
    payment: {
      method: { type: String, enum: ["cash", "gcash", "maya"], required: true },
      tendered: { type: Number, default: 0, min: 0 },
      change: { type: Number, default: 0, min: 0 },
      ref: { type: String, default: "", maxlength: 20 },
    },
    cashier: { type: ActorSchema, required: true },
  },
  { timestamps: true },
);
OrderSchema.index({ businessId: 1, seq: 1 }, { unique: true });
OrderSchema.index({ businessId: 1, clientId: 1 }, { unique: true });
OrderSchema.index({ businessId: 1, shiftId: 1 });
OrderSchema.index({ businessId: 1, createdAt: -1 });
OrderSchema.index({ businessId: 1, "payment.ref": 1 }, { partialFilterExpression: { "payment.ref": { $gt: "" } } });
tenantGuard(OrderSchema);

/** An order placed by a customer on the public page. Becomes a normal Order (a paid sale) when the owner completes it. */
export const ONLINE_STATUSES = ["new", "accepted", "ready", "out_for_delivery", "completed", "cancelled"] as const;
export type OnlineStatus = (typeof ONLINE_STATUSES)[number];
const OnlineOrderSchema = new Schema(
  {
    businessId: { type: ObjectId, required: true, index: true },
    /** Short number the customer and staff say out loud. Per business: 1, 2, 3 ... */
    number: { type: Number, required: true },
    /** Secret in the customer's tracking link. Always looked up together with the shop slug. */
    token: { type: String, required: true, unique: true, minlength: 16, maxlength: 40 },
    status: { type: String, enum: ONLINE_STATUSES, default: "new" },
    fulfilment: { type: String, enum: ["pickup", "delivery"], required: true },
    customer: {
      name: { type: String, required: true, maxlength: 60 },
      phone: { type: String, required: true, maxlength: 20 },
      address: { type: String, default: "", maxlength: 200 },
      landmark: { type: String, default: "", maxlength: 80 },
      note: { type: String, default: "", maxlength: 200 },
    },
    lines: { type: [OrderLineSchema], required: true },
    subtotal: { type: Number, required: true, min: 0 },
    fee: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    payMethod: { type: String, enum: ["cash", "gcash", "maya"], default: "cash" },
    history: { type: [{ _id: false, status: String, at: { type: Date, default: Date.now }, by: { type: String, default: "" } }], default: [] },
    cancelReason: { type: String, default: "", maxlength: 120 },
    saleOrderId: { type: ObjectId, default: null },
  },
  { timestamps: true },
);
OnlineOrderSchema.index({ businessId: 1, number: 1 }, { unique: true });
OnlineOrderSchema.index({ businessId: 1, status: 1, createdAt: -1 });
tenantGuard(OnlineOrderSchema);

type Id = Types.ObjectId;
export type BusinessDoc = {
  _id: Id; name: string; slug: string; plan: "starter" | "growth" | "pro"; billingPeriod: "weekly" | "monthly" | "yearly";
  status: "active" | "suspended"; type: string;
  paidUntil?: Date | null; trialEndsAt?: Date | null; upgradeRequest?: { plan: string; period: "weekly" | "monthly" | "yearly"; phone: string; ref: string; at: Date } | null; themeColor: string; logoUrl: string; logoKey?: string; coverUrl?: string; coverKey?: string; tagline?: string; hqNote: string;
  profile: { registeredName: string; tin: string; address: string; vatRegistered: boolean; phone: string };
  online: { enabled: boolean; configured?: boolean; accepting: boolean; pickup: boolean; delivery: boolean; deliveryFee: number; minOrder: number; note: string };
  createdAt: Date; updatedAt: Date;
};
export type OnlineOrderDoc = {
  _id: Id; businessId: Id; number: number; token: string; status: OnlineStatus; fulfilment: "pickup" | "delivery";
  customer: { name: string; phone: string; address: string; landmark: string; note: string };
  lines: { itemId: Id; name: string; qty: number; basePrice: number; choices: { choiceId: Id; label: string; price: number }[]; unitPrice: number; total: number }[];
  subtotal: number; fee: number; total: number; payMethod: "cash" | "gcash" | "maya";
  history: { status: string; at: Date; by: string }[]; cancelReason: string; saleOrderId: Id | null; createdAt: Date; updatedAt: Date;
};
export type AppHandoffDoc = { _id: Id; codeHash: string; challenge: string; userId?: Id; businessId?: Id; profile?: { sub: string; email: string; name: string; picture?: string }; expiresAt: Date };
export type GoogleSignupDoc = { _id: Id; tokenHash: string; sub: string; email: string; name: string; picture?: string; expiresAt: Date };
export type UserDoc = { _id: Id; email: string; passwordHash?: string; googleSub?: string; name: string; businessId: Id; role: "owner" | "manager"; title?: string; avatarUrl?: string; avatarKey?: string; lastLoginAt?: Date; createdAt: Date };
export type StaffDoc = { _id: Id; businessId: Id; name: string; role: "cashier" | "manager"; title?: string; pinHash: string; active: boolean; createdAt: Date };
export type BranchDoc = { _id: Id; businessId: Id; name: string; address: string };
export type RegisterDoc = { _id: Id; businessId: Id; branchId: Id; name: string; deviceTokenHash: string | null; pairedAt: Date | null; lastSeenAt: Date | null; createdAt: Date };
export type MediaDoc = { _id: Id; key: string; body: Buffer };
export type CategoryDoc = { _id: Id; businessId: Id; name: string; sort: number };
export type OptionGroupDoc = {
  _id: Id; businessId: Id; name: string; type: "single" | "multi"; required: boolean; max: number | null;
  choices: { _id: Id; label: string; price: number }[];
};
export type ItemDoc = {
  _id: Id; businessId: Id; categoryId: Id | null; name: string; description: string; price: number;
  optionGroupIds: Id[]; image: { key: string; url: string }; swatch: string; available: boolean; active: boolean; sort: number;
  recipe: { stockId: Id; qty: number }[];
  updatedAt: Date;
};
export type StockItemDoc = { _id: Id; businessId: Id; name: string; unit: "pcs" | "g" | "kg" | "ml" | "L"; qty: number; lowAt: number; active: boolean; updatedAt: Date };
export type PushTokenDoc = { _id: Id; businessId: Id; userId: Id; token: string; platform: "android" | "ios" };
export type VoucherDoc = { _id: Id; businessId: Id; code: string; kind: "percent" | "amount"; value: number; minSpend: number; maxUses: number; uses: number; expiresAt: Date | null; active: boolean; createdAt: Date };
export type ActorDoc = { kind: "user" | "staff"; id: string; name: string };
export type ShiftSummary = {
  orders: number;
  sales: number;
  cashSales: number;
  gcashSales: number;
  mayaSales: number;
  discounts: number;
};
export type ShiftDoc = {
  _id: Id; businessId: Id; branchId: Id; registerId: Id; status: "open" | "closed"; openedBy: ActorDoc; openedAt: Date;
  openingCash: number; closedBy: ActorDoc | null; closedAt: Date | null; expectedCash: number | null; countedCash: number | null;
  summary: ShiftSummary | null;
  moves?: CashMove[];
};
export type CashMove = { type: "in" | "out"; amount: number; reason: string; by: ActorDoc; approvedBy?: string; at: Date };
export type OrderDoc = {
  _id: Id; businessId: Id; branchId: Id; registerId: Id; shiftId: Id; seq: number; clientId: string; status: "paid" | "voided";
  orderType: "dine-in" | "takeout" | "delivery"; table: string;
  lines: { itemId: Id; name: string; qty: number; basePrice: number; choices: { choiceId: Id; label: string; price: number }[]; unitPrice: number; total: number }[];
  subtotal: number; discount: { kind: "none" | "sc" | "pwd" | "promo10" | "voucher"; amount: number; idNo: string; holder: string }; total: number;
  payment: { method: "cash" | "gcash" | "maya"; tendered: number; change: number; ref: string };
  cashier: ActorDoc; createdAt: Date;
};
export type AuditDoc = { _id: Id; businessId: Id; actor: { kind: string; id: string; name: string }; action: string; target: string; meta: Record<string, unknown>; createdAt: Date };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function model<T>(conn: Connection, name: string, schema: Schema<any>): Model<T> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (conn.models[name] as Model<T>) || (conn.model(name, schema as any) as unknown as Model<T>);
}

export async function db() {
  const conn = await sinopConnection();
  return {
    Business: model<BusinessDoc>(conn, "Business", BusinessSchema),
    User: model<UserDoc>(conn, "User", UserSchema),
    Media: model<MediaDoc>(conn, "Media", MediaSchema),
    GoogleSignup: model<GoogleSignupDoc>(conn, "GoogleSignup", GoogleSignupSchema),
    AppHandoff: model<AppHandoffDoc>(conn, "AppHandoff", AppHandoffSchema),
    Session: model<Record<string, unknown>>(conn, "Session", SessionSchema),
    LoginAttempt: model<{ key: string; count: number; expiresAt: Date }>(conn, "LoginAttempt", LoginAttemptSchema),
    Staff: model<StaffDoc>(conn, "Staff", StaffSchema),
    Branch: model<BranchDoc>(conn, "Branch", BranchSchema),
    Register: model<RegisterDoc>(conn, "Register", RegisterSchema),
    AuditLog: model<AuditDoc>(conn, "AuditLog", AuditLogSchema),
    Category: model<CategoryDoc>(conn, "Category", CategorySchema),
    OptionGroup: model<OptionGroupDoc>(conn, "OptionGroup", OptionGroupSchema),
    Item: model<ItemDoc>(conn, "Item", ItemSchema),
    Shift: model<ShiftDoc>(conn, "Shift", ShiftSchema),
    Order: model<OrderDoc>(conn, "Order", OrderSchema),
    OnlineOrder: model<OnlineOrderDoc>(conn, "OnlineOrder", OnlineOrderSchema),
    StockItem: model<StockItemDoc>(conn, "StockItem", StockItemSchema),
    StockMove: model<Record<string, unknown>>(conn, "StockMove", StockMoveSchema),
    Voucher: model<VoucherDoc>(conn, "Voucher", VoucherSchema),
    PushToken: model<PushTokenDoc>(conn, "PushToken", PushTokenSchema),
  };
}

export const oid = (id: string) => new mongoose.Types.ObjectId(id);
