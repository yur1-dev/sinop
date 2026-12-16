import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { authorizationUrl, googleConfigured, newOAuthState, OAUTH_COOKIE } from "@/server/google";
import { isChallenge } from "@/server/onboarding";
import { fail, isLocked } from "@/server/rate-limit";
import { clientIp } from "@/server/session";

export const dynamic = "force-dynamic";

/** Step 1: send the person to Google. State + PKCE verifier ride in a short-lived httpOnly cookie. */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const to = (path: string) => NextResponse.redirect(new URL(path, origin));
  if (!googleConfigured()) return to("/login?error=google_off");

  const ip = await clientIp();
  if (await isLocked(`gstart:${ip}`, 30)) return to("/login?error=google_busy");
  await fail(`gstart:${ip}`, 15 * 60_000);

  // From the Android app: ?app=<challenge>. The result is handed back through a deep link instead of a cookie.
  const app = req.nextUrl.searchParams.get("app") ?? "";
  if (app && !isChallenge(app)) return to("/login?error=google_failed");

  const { state, verifier } = newOAuthState();
  (await cookies()).set(OAUTH_COOKIE, `${state}.${verifier}${app ? `.${app}` : ""}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // must survive the redirect back from Google
    path: "/api/auth/google",
    maxAge: 600,
  });
  return NextResponse.redirect(authorizationUrl(origin, state, verifier));
}
