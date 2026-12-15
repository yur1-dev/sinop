import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/server/crypto";
import { GoogleAuthError } from "@/server/google-claims";
import { googleConfigured, GSIGNUP_COOKIE, OAUTH_COOKIE, profileFromCode } from "@/server/google";
import { resolveGoogleProfile, GOOGLE_SIGNUP_TTL_MS } from "@/server/onboarding";
import { createUserSession } from "@/server/session";

export const dynamic = "force-dynamic";

/** Step 2: Google sends the person back here with a one-time code. */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const to = (path: string) => NextResponse.redirect(new URL(path, origin));
  if (!googleConfigured()) return to("/login?error=google_off");

  const jar = await cookies();
  const saved = jar.get(OAUTH_COOKIE)?.value ?? "";
  jar.delete(OAUTH_COOKIE);
  const [state, verifier] = saved.split(".");
  const q = req.nextUrl.searchParams;
  if (q.get("error")) return to("/login?error=google_cancelled");
  const code = q.get("code") ?? "";
  const gotState = q.get("state") ?? "";
  // The state we set before leaving must come back unchanged, or this request wasn't started by this browser.
  if (!state || !verifier || !code || !gotState || !safeEqual(state, gotState)) return to("/login?error=google_failed");

  try {
    const profile = await profileFromCode(origin, code, verifier);
    const outcome = await resolveGoogleProfile(profile);
    if (outcome.kind === "conflict") return to("/login?error=google_conflict");
    if (outcome.kind === "login") {
      await createUserSession(outcome.user);
      return to("/app");
    }
    jar.set(GSIGNUP_COOKIE, outcome.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: GOOGLE_SIGNUP_TTL_MS / 1000,
    });
    return to("/signup/business");
  } catch (err) {
    if (err instanceof GoogleAuthError && err.code === "unverified_email") return to("/login?error=google_unverified");
    console.error("[google] sign-in failed", err instanceof Error ? err.message : err);
    return to("/login?error=google_failed");
  }
}
