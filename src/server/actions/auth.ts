"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidPhPhone } from "@/lib/input-rules";
import { GSIGNUP_COOKIE } from "../google";
import { createBusinessWithOwner, getPendingGoogle } from "../onboarding";
import { db } from "../models";
import { clear, fail, isLocked } from "../rate-limit";
import { clientIp, createUserSession, destroyStaffSession, destroyUserSession } from "../session";
import { email as vEmail, keep, password as vPassword, safeAction, slugify, str, UserError, type ActionState } from "../validate";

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

    const { user } = await createBusinessWithOwner({
      businessName,
      type,
      owner: { email, name, passwordHash: await bcrypt.hash(password, 12) },
    });
    await fail(`signup:${ip}`, 3600_000);
    await createUserSession(user);
  });
  if (res.ok) redirect("/app?welcome=1");
  return { ...res, fields: keep(form, ["businessName", "name", "email", "type"]) };
}

/** Second step for people who came in with Google: they only add their business details, no password. */
export async function completeGoogleSignup(_prev: ActionState, form: FormData): Promise<ActionState> {
  const res = await safeAction(async () => {
    const pending = await getPendingGoogle((await cookies()).get(GSIGNUP_COOKIE)?.value);
    if (!pending) throw new UserError("Your Google sign-in timed out. Go back and tap Continue with Google again.");
    const businessName = str(form.get("businessName"), 80);
    const name = str(form.get("name"), 80);
    const type = str(form.get("type"), 20);
    const phone = str(form.get("phone"), 30);
    if (businessName.length < 2) throw new UserError("Enter your business name.");
    if (name.length < 2) throw new UserError("Enter your name.");
    if (phone && !isValidPhPhone(phone)) throw new UserError("Enter a Philippine number, like 0917 123 4567.");

    const ip = await clientIp();
    if (await isLocked(`signup:${ip}`, 5)) throw new UserError("Too many sign-ups from this network. Try again in an hour.");

    const { user } = await createBusinessWithOwner({ businessName, type, phone, owner: { email: pending.email, name, googleSub: pending.sub, avatarUrl: pending.picture || undefined } });
    await fail(`signup:${ip}`, 3600_000);
    const { GoogleSignup } = await db();
    await GoogleSignup.deleteMany({ sub: pending.sub });
    (await cookies()).delete(GSIGNUP_COOKIE);
    await createUserSession(user);
  });
  if (res.ok) redirect("/app?welcome=1");
  return { ...res, fields: keep(form, ["businessName", "name", "type", "phone"]) };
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
