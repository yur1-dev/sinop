import mongoose from "mongoose";

const TenantSchema = new mongoose.Schema({
  businessName: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  logoUrl: { type: String, default: "" },
  themeColor: { type: String, default: "#0F7A65" }, // Sinop pandan-600 as default
  ownerAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
  plan: { type: String, enum: ["free", "paid"], default: "free" },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.Tenant || mongoose.model("Tenant", TenantSchema);
