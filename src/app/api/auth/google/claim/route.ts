import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { GSIGNUP_COOKIE } from "@/server/google";
import { claimAppHandoff, GOOGLE_SIGNUP_TTL_MS } from "@/server/onboarding";
import { fail, isLocked } from "@/server/rate-limit";
import { clientIp, createUserSession } from "@/server/session";

export const dynamic = "force-dynamic";

/**
 * Android app, last step. The app window opens this with the one-time code from the browser plus the secret it kept.
 * We hand back the session here, inside the app window, so the browser never holds the login.
 */
export async function GET(req: NextRequest) {
  // Relative redirects on purpose: the app window only follows its own site, so never depend on what origin the server thinks it has.
  const to = (path: string) => new NextResponse(null, { status: 307, headers: { location: path, "cache-control": "no-store" } });
  const ip = await clientIp();
  if (await isLocked(`gclaim:${ip}`, 20)) return to("/login?error=google_busy");
  await fail(`gclaim:${ip}`, 10 * 60_000);

  const q = req.nextUrl.searchParams;
  const result = await claimAppHandoff(q.get("code") ?? "", q.get("verifier") ?? "");
  if (!result) return to("/login?error=google_failed");
  if (result.kind === "login") {
    await createUserSession(result.user);
    return to("/app");
  }
  (await cookies()).set(GSIGNUP_COOKIE, result.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GOOGLE_SIGNUP_TTL_MS / 1000,
  });
  return to("/signup/business");
}
