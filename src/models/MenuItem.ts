import mongoose, { Schema, model, models } from "mongoose";

const OptionChoiceSchema = new Schema(
  {
    label: { type: String, required: true },
    price: { type: Number, default: 0 },
  },
  { _id: false },
);

const OptionGroupSchema = new Schema(
  {
    name: { type: String, required: true },
    type: { type: String, enum: ["single", "multi"], default: "single" },
    required: { type: Boolean, default: false },
    max: { type: Number },
    choices: { type: [OptionChoiceSchema], default: [] },
  },
  { _id: false },
);

const MenuItemSchema = new Schema(
  {
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    price: { type: Number, required: true },
    category: { type: String, required: true },
    image: { type: String, default: "" },
    available: { type: Boolean, default: true },
    variants: { type: [String], default: [] },
    options: { type: [OptionGroupSchema], default: [] },
    cost: { type: Number, default: null },
  },
  { timestamps: true },
);

// speeds up "get this tenant's menu, grouped by category" queries
MenuItemSchema.index({ tenantId: 1, category: 1 });

export const MenuItem = models.MenuItem || model("MenuItem", MenuItemSchema);
