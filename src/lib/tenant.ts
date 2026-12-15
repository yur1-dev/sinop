import { NextRequest } from "next/server";
import { connectDB } from "@/lib/mongodb";
import mongoose from "mongoose";
import Tenant from "@/models/Tenant";

/**
 * Resolves the tenantId a request belongs to.
 *
 * - Staff/admin requests: middleware has already verified the session
 *   and attached "x-tenant-id" as a header — trust that directly.
 * - Public/customer requests (no session — e.g. loading the menu,
 *   placing an order): there is no header, so the tenant comes from
 *   a slug instead. Pass it as `slug` (from a "?t=" query param on
 *   GET, or a `tenantSlug` field in a POST body) and it's looked up
 *   against the Tenant collection.
 *
 * Returns null if the tenant can't be determined either way.
 */
export async function resolveTenantId(
  req: NextRequest,
  slug?: string | null,
): Promise<string | null> {
  const headerTenantId = req.headers.get("x-tenant-id");
  if (headerTenantId) return headerTenantId;

  if (!slug) return null;

  await connectDB();
  const tenant = await Tenant.findOne({ slug }).lean();
  if (!tenant) return null;
  return (tenant._id as mongoose.Types.ObjectId).toString();
}
