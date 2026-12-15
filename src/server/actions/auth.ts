"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "../audit";
import { db } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { clientIp, createUserSession, destroyStaffSession, destroyUserSession } from "../session";
import { email as vEmail, keep, password as vPassword, safeAction, slugify, str, UserError, type ActionState } from "../validate";

const BUSINESS_TYPES = ["cafe", "restaurant", "kiosk", "bakery", "retail", "other"];
// Constant-cost compare target so "no such email" takes as long as "wrong password".
let dummyHash: string | undefined;

export async function signup(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const businessName = str(form.get("businessName"), 80);
    const name = str(form.get("name"), 80);
    const email = vEmail(form.get("email"));
    const password = vPassword(form.get("password"));
    const type = str(form.get("type"), 20);
    if (businessName.length < 2) throw new UserError("Enter your business name.");
    if (name.length < 2) throw new UserError("Enter your name.");
    if (!email) throw new UserError("Enter a valid email.");
    if (!password) throw new UserError("Password needs at least 10 characters.");

    const ip = await clientIp();
    if (await isLocked(`signup:${ip}`, 5)) throw new UserError("Too many sign-ups from this network. Try again in an hour.");

    const { Business, User, Branch, Register } = await db();
    if (await User.exists({ email })) throw new UserError("That email already has a Sinop account. Log in instead.");

    // Unique slug: "kape-ni-ate", then "kape-ni-ate-2", ...
    const base = slugify(businessName);
    let slug = base;
    for (let i = 2; await Business.exists({ slug }); i++) slug = `${base}-${i}`;

    const business = await Business.create({
      name: businessName,
      slug,
      type: BUSINESS_TYPES.includes(type) ? type : "other",
    });
    try {
      const branch = await Branch.create({ businessId: business._id, name: "Main branch" });
      await Register.create({ businessId: business._id, branchId: branch._id, name: "Register 1" });
      const user = await User.create({
        email,
        name,
        businessId: business._id,
        role: "owner",
        passwordHash: await bcrypt.hash(password, 12),
      });
      await fail(`signup:${ip}`, 3600_000);
      await audit(String(business._id), { kind: "user", id: String(user._id), name }, "business.created", businessName);
      await createUserSession(user);
    } catch (err) {
      // Roll back the half-made business so the slug/email can be reused.
      await Promise.allSettled([
        Branch.deleteMany({ businessId: business._id }),
        Register.deleteMany({ businessId: business._id }),
        Business.deleteOne({ _id: business._id }),
      ]);
      if (err && typeof err === "object" && "code" in err && (err as { code: number }).code === 11000) {
        throw new UserError("That email already has a Sinop account. Log in instead.");
      }
      throw err;
    }
  });
  if (res.ok) redirect("/app?welcome=1");
  return { ...res, fields: keep(form, ["businessName", "name", "email", "type"]) };
}

export async function login(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const email = vEmail(form.get("email"));
    const password = typeof form.get("password") === "string" ? (form.get("password") as string).slice(0, 200) : "";
    if (!email || !password) throw new UserError("Enter your email and password.");

    const ip = await clientIp();
    const kEmail = `login:${email}`;
    const kIp = `loginip:${ip}`;
    if ((await isLocked(kEmail, 5)) || (await isLocked(kIp, 30))) {
      throw new UserError("Too many tries. Wait 15 minutes, then try again.");
    }

    const { User } = await db();
    const user = await User.findOne({ email }).select("+passwordHash");
    const ok = await bcrypt.compare(password, user?.passwordHash ?? (dummyHash ??= await bcrypt.hash("sinop-dummy-password", 12)));
    if (!user || !ok) {
      await Promise.all([fail(kEmail, 15 * 60_000), fail(kIp, 15 * 60_000)]);
      throw new UserError("Wrong email or password.");
    }
    await clear(kEmail);
    await User.updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });
    await createUserSession(user);
  });
  if (res.ok) redirect("/app");
  return { ...res, fields: keep(form, ["email"]) };
}

export async function logout(): Promise<void> {
  await destroyStaffSession();
  await destroyUserSession();
  redirect("/login");
}
