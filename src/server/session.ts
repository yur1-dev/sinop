import { cookies, headers } from "next/headers";
import { cache } from "react";
import { hashToken, randomToken } from "./crypto";
import { db, oid, type BusinessDoc, type UserDoc } from "./models";
import { planState, type PlanState } from "./plan-state";

// Cookie names. Owner login and the register's staff login are separate, so an owner
// can be signed in on a tablet while cashiers lock/unlock the register with PINs.
export const USER_COOKIE = "sinop_sid";
export const STAFF_COOKIE = "sinop_pos";
export const DEVICE_COOKIE = "sinop_device";

const USER_TTL_MS = 14 * 24 * 3600 * 1000; // 14 days
const STAFF_TTL_MS = 14 * 3600 * 1000; // one long shift
const DEVICE_TTL_S = 400 * 24 * 3600; // browsers cap cookies at ~400 days
const UNLOCK_MS = 5 * 60_000; // idle time before the owner PIN is asked again on a register

const secure = process.env.NODE_ENV === "production";

async function clientMeta() {
  const h = await headers();
  return {
    ip: (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "",
    userAgent: (h.get("user-agent") ?? "").slice(0, 300),
  };
}

export async function clientIp(): Promise<string> {
  return (await clientMeta()).ip || "unknown";
}

// ---------- Owner / manager ----------

export async function createUserSession(user: { _id: unknown; businessId: unknown }) {
  const { Session } = await db();
  const token = randomToken();
  const expiresAt = new Date(Date.now() + USER_TTL_MS);
  await Session.create({
    tokenHash: hashToken(token),
    kind: "user",
    userId: user._id,
    businessId: user.businessId,
    expiresAt,
    ...(await clientMeta()),
  });
  (await cookies()).set(USER_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", expires: expiresAt });
}

export type UserContext = {
  kind: "user";
  userId: string;
  businessId: string;
  name: string;
  email: string;
  role: "owner" | "manager";
  title: string;
  avatarUrl: string;
  isHq: boolean;
  unlockedUntil: number;
  business: { id: string; name: string; slug: string; plan: string; status: string; billingPeriod: string; source: PlanState["source"]; endsAt: Date | null; daysLeft: number | null };
};

function hqEmails(): string[] {
  return (process.env.SINOP_HQ_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** Current owner/manager, or null. Cached per request. */
export const getUser = cache(async (): Promise<UserContext | null> => {
  const token = (await cookies()).get(USER_COOKIE)?.value;
  if (!token) return null;
  const { Session, User, Business } = await db();
  const s = await Session.findOne({ tokenHash: hashToken(token), kind: "user", expiresAt: { $gt: new Date() } }).lean<{
    userId: unknown;
    businessId: unknown;
    unlockedUntil?: Date;
  }>();
  if (!s) return null;
  const [u, b] = await Promise.all([
    User.findById(s.userId).lean<UserDoc>(),
    Business.findById(s.businessId).lean<BusinessDoc>(),
  ]);
  if (!u || !b || String(u.businessId) !== String(b._id)) return null;
  const state = planState(b);
  return {
    kind: "user",
    userId: String(u._id),
    businessId: String(b._id),
    name: u.name,
    email: u.email,
    role: (u.role ?? "owner") as "owner" | "manager",
    title: u.title ?? "",
    avatarUrl: u.avatarUrl ?? "",
    isHq: hqEmails().includes(u.email),
    unlockedUntil: s.unlockedUntil?.getTime() ?? 0,
    business: {
      id: String(b._id),
      name: b.name,
      slug: b.slug,
      plan: state.plan,
      source: state.source,
      endsAt: state.endsAt,
      daysLeft: state.daysLeft,
      status: b.status ?? "active",
      billingPeriod: b.billingPeriod ?? "monthly",
    },
  };
});

/** Opens (or closes) the back office for this owner session on a register. */
export async function setOwnerUnlock(open: boolean) {
  const token = (await cookies()).get(USER_COOKIE)?.value;
  if (!token) return;
  const { Session } = await db();
  await Session.updateOne({ tokenHash: hashToken(token), kind: "user" }, { $set: { unlockedUntil: open ? new Date(Date.now() + UNLOCK_MS) : null } });
}

/** True when this device is one of the owner's registers and they haven't entered their PIN lately. */
export async function ownerLocked(u: UserContext): Promise<boolean> {
  const device = await getDevice();
  if (!device || device.businessId !== u.businessId) return false;
  const left = u.unlockedUntil - Date.now();
  if (left <= 0) return true;
  if (left < UNLOCK_MS / 2) await setOwnerUnlock(true); // still in use: keep it open
  return false;
}

export async function destroyUserSession() {
  const jar = await cookies();
  const token = jar.get(USER_COOKIE)?.value;
  if (token) {
    const { Session } = await db();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  jar.delete(USER_COOKIE);
}

// ---------- Register device ----------

export type DeviceContext = { registerId: string; registerName: string; businessId: string; branchId: string };

/** The register this browser is paired to, from the long-lived device cookie. */
export const getDevice = cache(async (): Promise<DeviceContext | null> => {
  const token = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!token) return null;
  const { Register } = await db();
  // Looked up by the secret token hash; the result tells us the businessId.
  const r = await Register.collection.findOne({ deviceTokenHash: hashToken(token) });
  if (!r) return null;
  return {
    registerId: String(r._id),
    registerName: String(r.name),
    businessId: String(r.businessId),
    branchId: String(r.branchId),
  };
});

/** Pairs this browser to a register. Returns nothing; the token only lives in the cookie. */
export async function pairDevice(businessId: string, registerId: string) {
  const { Register } = await db();
  const token = randomToken();
  const res = await Register.updateOne(
    { businessId: oid(businessId), _id: oid(registerId) },
    { $set: { deviceTokenHash: hashToken(token), pairedAt: new Date(), lastSeenAt: new Date() } },
  );
  if (res.matchedCount !== 1) throw new Error("Register not found");
  (await cookies()).set(DEVICE_COOKIE, token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: DEVICE_TTL_S });
}

// ---------- Staff (PIN on a paired register) ----------

export type StaffContext = {
  kind: "staff";
  businessId: string;
  registerId: string;
  staffId: string | null; // null when the owner opened the register themself
  userId: string | null;
  name: string;
  role: "cashier" | "manager" | "owner";
};

export async function createStaffSession(p: {
  businessId: string;
  registerId: string;
  staffId?: string;
  userId?: string;
}) {
  const { Session } = await db();
  const token = randomToken();
  const expiresAt = new Date(Date.now() + STAFF_TTL_MS);
  await Session.create({
    tokenHash: hashToken(token),
    kind: "staff",
    businessId: oid(p.businessId),
    registerId: oid(p.registerId),
    staffId: p.staffId ? oid(p.staffId) : undefined,
    userId: p.userId ? oid(p.userId) : undefined,
    expiresAt,
    ...(await clientMeta()),
  });
  (await cookies()).set(STAFF_COOKIE, token, { httpOnly: true, secure, sameSite: "strict", path: "/", expires: expiresAt });
}

export const getStaff = cache(async (): Promise<StaffContext | null> => {
  const device = await getDevice();
  if (!device) return null;
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return null;
  const { Session, Staff, User } = await db();
  const s = await Session.findOne({ tokenHash: hashToken(token), kind: "staff", expiresAt: { $gt: new Date() } }).lean<{
    businessId: unknown;
    registerId: unknown;
    staffId?: unknown;
    userId?: unknown;
  }>();
  // The staff session must belong to THIS device's register.
  if (!s || String(s.registerId) !== device.registerId || String(s.businessId) !== device.businessId) return null;
  if (s.staffId) {
    const st = await Staff.findOne({ businessId: oid(device.businessId), _id: s.staffId, active: true }).lean<{
      name: string;
      role: "cashier" | "manager";
    }>();
    if (!st) return null;
    return { kind: "staff", businessId: device.businessId, registerId: device.registerId, staffId: String(s.staffId), userId: null, name: st.name, role: st.role };
  }
  const u = await User.findById(s.userId).lean<{ name: string; businessId: unknown }>();
  if (!u || String(u.businessId) !== device.businessId) return null;
  return { kind: "staff", businessId: device.businessId, registerId: device.registerId, staffId: null, userId: String(s.userId), name: u.name, role: "owner" };
});

export async function destroyStaffSession() {
  const jar = await cookies();
  const token = jar.get(STAFF_COOKIE)?.value;
  if (token) {
    const { Session } = await db();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  jar.delete(STAFF_COOKIE);
}
