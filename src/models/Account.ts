import mongoose from "mongoose";
const AccountSchema = new mongoose.Schema({
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant", required: true },
  username: { type: String, required: true },
  displayName: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin", "staff"], default: "staff" },
  createdAt: { type: Date, default: Date.now },
});

// username only needs to be unique WITHIN a tenant, not globally
AccountSchema.index({ tenantId: 1, username: 1 }, { unique: true });

export default mongoose.models.Account ||
  mongoose.model("Account", AccountSchema);