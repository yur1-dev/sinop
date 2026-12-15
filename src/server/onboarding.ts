import { audit } from "./audit";
import { hashToken, randomToken } from "./crypto";
import type { GoogleProfile } from "./google-claims";
import { db } from "./models";
import { slugify, UserError } from "./validate";

export const BUSINESS_TYPES = ["cafe", "restaurant", "kiosk", "bakery", "retail", "other"];
export const GOOGLE_SIGNUP_TTL_MS = 30 * 60_000;
const DUPLICATE = "That email already has a Sinop account. Log in instead.";

/** Makes a business with its first branch, first register and its owner. Rolls everything back if any step fails. */
export async function createBusinessWithOwner(p: {
  businessName: string;
  type: string;
  phone?: string;
  owner: { email: string; name: string; passwordHash?: string; googleSub?: string };
}) {
  const { Business, User, Branch, Register } = await db();
  if (await User.exists({ email: p.owner.email })) throw new UserError(DUPLICATE);

  // Unique slug: "kape-ni-ate", then "kape-ni-ate-2", ...
  const base = slugify(p.businessName);
  let slug = base;
  for (let i = 2; await Business.exists({ slug }); i++) slug = `${base}-${i}`;

  const business = await Business.create({
    name: p.businessName,
    slug,
    type: BUSINESS_TYPES.includes(p.type) ? p.type : "other",
    ...(p.phone ? { profile: { phone: p.phone } } : {}),
  });
  try {
    const branch = await Branch.create({ businessId: business._id, name: "Main branch" });
    await Register.create({ businessId: business._id, branchId: branch._id, name: "Register 1" });
    const user = await User.create({ ...p.owner, businessId: business._id, role: "owner" });
    await audit(String(business._id), { kind: "user", id: String(user._id), name: p.owner.name }, "business.created", p.businessName);
    return { business, user };
  } catch (err) {
    // Roll back the half-made business so the slug/email can be reused.
    await Promise.allSettled([
      Branch.deleteMany({ businessId: business._id }),
      Register.deleteMany({ businessId: business._id }),
      Business.deleteOne({ _id: business._id }),
    ]);
    if (err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000) throw new UserError(DUPLICATE);
    throw err;
  }
}

export type GoogleOutcome =
  | { kind: "login"; user: { _id: unknown; businessId: unknown } }
  | { kind: "new"; token: string }
  | { kind: "conflict" };

/**
 * Decides what a verified Google profile means:
 *  - we know this Google account  -> log in
 *  - we know the email (password account) -> link Google to it, log in (safe: Google verified the email)
 *  - brand new -> park the profile for 30 minutes and send them to set up their business
 */
export async function resolveGoogleProfile(p: GoogleProfile): Promise<GoogleOutcome> {
  const { User, GoogleSignup } = await db();
  let user = await User.findOne({ googleSub: p.sub });
  if (!user) {
    const byEmail = await User.findOne({ email: p.email });
    if (byEmail) {
      // This email already belongs to a DIFFERENT Google account: refuse rather than guess.
      if (byEmail.googleSub && byEmail.googleSub !== p.sub) return { kind: "conflict" };
      await User.updateOne({ _id: byEmail._id }, { $set: { googleSub: p.sub } });
      user = byEmail;
    }
  }
  if (user) {
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    return { kind: "login", user: { _id: user._id, businessId: user.businessId } };
  }
  const token = randomToken();
  await GoogleSignup.create({ tokenHash: hashToken(token), sub: p.sub, email: p.email, name: p.name, expiresAt: new Date(Date.now() + GOOGLE_SIGNUP_TTL_MS) });
  return { kind: "new", token };
}

export async function getPendingGoogle(token: string | undefined) {
  if (!token) return null;
  const { GoogleSignup } = await db();
  return GoogleSignup.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).lean<{ sub: string; email: string; name: string }>();
}
