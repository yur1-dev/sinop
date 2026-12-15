import mongoose, { Schema, model, models } from "mongoose";

// Leads from the marketing site's "Book a setup visit" form.
// Not tenant-scoped: these belong to Sinop itself, not to a merchant.
const DemoRequestSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    business: { type: String, required: true, trim: true, maxlength: 120 },
    businessType: {
      type: String,
      enum: ["cafe", "restaurant", "kiosk", "bakery", "retail", "other"],
      required: true,
    },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    contact: { type: String, required: true, trim: true, maxlength: 120 }, // phone, email or Messenger
    preferredDate: { type: String, default: "", maxlength: 20 },
    interest: { type: String, enum: ["pos", "bundle", "founding", "website"], default: "founding" },
    message: { type: String, default: "", trim: true, maxlength: 1000 },
    status: { type: String, enum: ["new", "contacted", "scheduled", "won", "lost"], default: "new" },
    ipHash: { type: String, default: "" }, // sha256, only for spam throttling
  },
  { timestamps: true },
);

DemoRequestSchema.index({ createdAt: -1 });
DemoRequestSchema.index({ ipHash: 1, createdAt: -1 });

export const DemoRequest = models.DemoRequest || model("DemoRequest", DemoRequestSchema);
