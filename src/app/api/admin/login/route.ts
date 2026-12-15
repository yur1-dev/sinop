// Now issues the same signed 3s_session token as the regular account
// login, instead of a separate unsigned "admin_session" cookie. This
// means admin sessions carry tenantId too, and are cryptographically
// signed rather than a plaintext "authenticated" marker.
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import Account from "@/models/Account";
import bcrypt from "bcryptjs";
import { signSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  await connectDB();
  const account = await Account.findOne({
    username: username.trim().toLowerCase(),
  });

  if (!account || account.role !== "admin") {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const match = await bcrypt.compare(password, account.passwordHash);
  if (!match) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  if (!account.tenantId) {
    return NextResponse.json(
      { error: "Account is not linked to a business" },
      { status: 401 },
    );
  }

  const token = await signSession(
    account.role,
    account.displayName,
    account.tenantId.toString(),
  );

  const res = NextResponse.json({ success: true });
  res.cookies.set("3s_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    domain:
      process.env.NODE_ENV === "production" ? ".3rdspace.shop" : undefined,
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.delete("3s_session");
  return res;
}
