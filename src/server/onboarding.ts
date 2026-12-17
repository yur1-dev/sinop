import { trialEnd } from "./plan-state";
import { audit } from "./audit";
import { createHash } from "node:crypto";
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
  owner: { email: string; name: string; passwordHash?: string; googleSub?: string; avatarUrl?: string };
}) {
  const { Business, User, Branch, Register } = await db();
  if (await User.exists({ email: p.owner.email })) throw new UserError(DUPLICATE);

  // Unique slug: "kape-ni-ate", then "kape-ni-ate-2", ...
  const base = slugify(p.businessName);
  let slug = base;
  for (let i = 2; await Business.exists({ slug }); i++) slug = `${base}-${i}`;

  const business = await Business.create({
    trialEndsAt: trialEnd(),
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
  | { kind: "new"; token: string; profile: GoogleProfile }
  | { kind: "conflict" };

/**
 * Decides what a verified Google profile means:
 *  - we know this Google account  -> log in
 *  - we know the email (password account) -> link Google to it, log in (safe: Google verified the email)
 *  - brand new -> park the profile for 30 minutes and send them to set up their business
 */
export async function resolveGoogleProfile(p: GoogleProfile): Promise<GoogleOutcome> {
  const { User } = await db();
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
    // Keep the Google photo fresh, unless they uploaded their own.
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date(), ...(p.picture && !user.avatarKey ? { avatarUrl: p.picture } : {}) } });
    return { kind: "login", user: { _id: user._id, businessId: user.businessId } };
  }
  return { kind: "new", token: await parkGoogleProfile(p), profile: p };
}

/** Keeps a new Google person's details for 30 minutes while they set up their business. Returns the secret that finds it. */
export async function parkGoogleProfile(p: GoogleProfile): Promise<string> {
  const { GoogleSignup } = await db();
  const token = randomToken();
  await GoogleSignup.create({ tokenHash: hashToken(token), sub: p.sub, email: p.email, name: p.name, picture: p.picture ?? "", expiresAt: new Date(Date.now() + GOOGLE_SIGNUP_TTL_MS) });
  return token;
}

const HANDOFF_TTL_MS = 2 * 60_000;
const B64URL_43 = /^[A-Za-z0-9_-]{43}$/;
export const isChallenge = (v: string) => B64URL_43.test(v);

/** Android app: leave a one-time code for the app to collect. `challenge` = base64url sha256 of a secret only the app holds. */
export async function createAppHandoff(challenge: string, outcome: { user: { _id: unknown; businessId: unknown } } | { profile: GoogleProfile }): Promise<string> {
  if (!isChallenge(challenge)) throw new Error("bad challenge");
  const { AppHandoff } = await db();
  const code = randomToken();
  await AppHandoff.create({
    codeHash: hashToken(code),
    challenge,
    ...("user" in outcome ? { userId: outcome.user._id as never, businessId: outcome.user.businessId as never } : { profile: outcome.profile }),
    expiresAt: new Date(Date.now() + HANDOFF_TTL_MS),
  });
  return code;
}

export type HandoffResult = { kind: "login"; user: { _id: unknown; businessId: unknown } } | { kind: "new"; token: string } | null;

/** The app comes back with the code and its secret. One use only; wrong secret burns nothing but also gets nothing. */
export async function claimAppHandoff(code: string, verifier: string): Promise<HandoffResult> {
  if (!code || !verifier || verifier.length < 32 || verifier.length > 128) return null;
  const { AppHandoff } = await db();
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const doc = await AppHandoff.findOneAndDelete({ codeHash: hashToken(code), challenge, expiresAt: { $gt: new Date() } }).lean();
  if (!doc) return null;
  if (doc.userId && doc.businessId) return { kind: "login", user: { _id: doc.userId, businessId: doc.businessId } };
  if (doc.profile) return { kind: "new", token: await parkGoogleProfile(doc.profile) };
  return null;
}

export async function getPendingGoogle(token: string | undefined) {
  if (!token) return null;
  const { GoogleSignup } = await db();
  return GoogleSignup.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).lean<{ sub: string; email: string; name: string; picture?: string }>();
}
