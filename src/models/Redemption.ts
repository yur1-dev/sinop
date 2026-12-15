import mongoose from "mongoose";

const RedemptionSchema = new mongoose.Schema({
  tenantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Tenant",
    required: true,
  },
  type: { type: String, enum: ["drink", "food"], required: true },
  date: { type: String, required: true },
  customerName: { type: String, default: "" },
  ip: { type: String, default: "" },
  code: { type: String, default: "" },
  used: { type: Boolean, default: false },
  redeemedAt: { type: Date, default: Date.now },
});

RedemptionSchema.index({ tenantId: 1, date: 1 });
RedemptionSchema.index({ tenantId: 1, code: 1 });

export default mongoose.models.Redemption ||
  mongoose.model("Redemption", RedemptionSchema);
