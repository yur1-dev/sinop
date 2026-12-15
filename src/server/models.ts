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
    type: { type: String, default: "other", maxlength: 20 },
    profile: {
      registeredName: { type: String, default: "", maxlength: 120 },
      tin: { type: String, default: "", maxlength: 20 },
      address: { type: String, default: "", maxlength: 240 },
      vatRegistered: { type: Boolean, default: false },
      phone: { type: String, default: "", maxlength: 30 },
    },
    themeColor: { type: String, default: "#0F7A65", match: /^#[0-9a-fA-F]{6}$/ },
    logoUrl: { type: String, default: "" },
    hqNote: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true },
);

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    businessId: { type: ObjectId, ref: "Business", required: true, index: true },
    role: { type: String, enum: ["owner", "manager"], default: "owner" },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

const SessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    kind: { type: String, enum: ["user", "staff"], required: true },
    businessId: { type: ObjectId, required: true, index: true },
    userId: { type: ObjectId },
    staffId: { type: ObjectId },
    registerId: { type: ObjectId },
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
  },
  { timestamps: true },
);
ItemSchema.index({ businessId: 1, active: 1, categoryId: 1, sort: 1 });
tenantGuard(ItemSchema);

type Id = Types.ObjectId;
export type BusinessDoc = {
  _id: Id; name: string; slug: string; plan: "starter" | "growth" | "pro"; billingPeriod: "weekly" | "monthly" | "yearly";
  status: "active" | "suspended"; type: string; themeColor: string; logoUrl: string; hqNote: string;
  profile: { registeredName: string; tin: string; address: string; vatRegistered: boolean; phone: string };
  createdAt: Date; updatedAt: Date;
};
export type UserDoc = { _id: Id; email: string; passwordHash: string; name: string; businessId: Id; role: "owner" | "manager"; lastLoginAt?: Date; createdAt: Date };
export type StaffDoc = { _id: Id; businessId: Id; name: string; role: "cashier" | "manager"; pinHash: string; active: boolean; createdAt: Date };
export type BranchDoc = { _id: Id; businessId: Id; name: string; address: string };
export type RegisterDoc = { _id: Id; businessId: Id; branchId: Id; name: string; deviceTokenHash: string | null; pairedAt: Date | null; lastSeenAt: Date | null; createdAt: Date };
export type CategoryDoc = { _id: Id; businessId: Id; name: string; sort: number };
export type OptionGroupDoc = {
  _id: Id; businessId: Id; name: string; type: "single" | "multi"; required: boolean; max: number | null;
  choices: { _id: Id; label: string; price: number }[];
};
export type ItemDoc = {
  _id: Id; businessId: Id; categoryId: Id | null; name: string; description: string; price: number;
  optionGroupIds: Id[]; image: { key: string; url: string }; swatch: string; available: boolean; active: boolean; sort: number;
  updatedAt: Date;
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
    Session: model<Record<string, unknown>>(conn, "Session", SessionSchema),
    LoginAttempt: model<{ key: string; count: number; expiresAt: Date }>(conn, "LoginAttempt", LoginAttemptSchema),
    Staff: model<StaffDoc>(conn, "Staff", StaffSchema),
    Branch: model<BranchDoc>(conn, "Branch", BranchSchema),
    Register: model<RegisterDoc>(conn, "Register", RegisterSchema),
    AuditLog: model<AuditDoc>(conn, "AuditLog", AuditLogSchema),
    Category: model<CategoryDoc>(conn, "Category", CategorySchema),
    OptionGroup: model<OptionGroupDoc>(conn, "OptionGroup", OptionGroupSchema),
    Item: model<ItemDoc>(conn, "Item", ItemSchema),
  };
}

export const oid = (id: string) => new mongoose.Types.ObjectId(id);
