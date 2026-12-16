import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { safeEqual } from "@/server/crypto";
import { GoogleAuthError } from "@/server/google-claims";
import { googleConfigured, GSIGNUP_COOKIE, OAUTH_COOKIE, profileFromCode } from "@/server/google";
import { createAppHandoff, isChallenge, resolveGoogleProfile, GOOGLE_SIGNUP_TTL_MS } from "@/server/onboarding";
import { createUserSession } from "@/server/session";

export const dynamic = "force-dynamic";

/** Step 2: Google sends the person back here with a one-time code. */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const to = (path: string) => NextResponse.redirect(new URL(path, origin));
  const jar = await cookies();
  const saved = jar.get(OAUTH_COOKIE)?.value ?? "";
  jar.delete(OAUTH_COOKIE);
  const [state, verifier, appChallenge = ""] = saved.split(".");
  const fromApp = isChallenge(appChallenge);
  // Android app: hand control back to the app through its deep link. Plain page, so Chrome Custom Tabs open the app reliably.
  const back = (kv: string) => appPage(`sinop://auth?${kv}`);
  const finish = (webPath: string, appKv: string) => (fromApp ? back(appKv) : to(webPath));
  if (!googleConfigured()) return finish("/login?error=google_off", "error=google_off");

  const q = req.nextUrl.searchParams;
  if (q.get("error")) return finish("/login?error=google_cancelled", "error=google_cancelled");
  const code = q.get("code") ?? "";
  const gotState = q.get("state") ?? "";
  // The state we set before leaving must come back unchanged, or this request wasn't started by this browser.
  if (!state || !verifier || !code || !gotState || !safeEqual(state, gotState)) return finish("/login?error=google_failed", "error=google_failed");

  try {
    const profile = await profileFromCode(origin, code, verifier);
    const outcome = await resolveGoogleProfile(profile);
    if (outcome.kind === "conflict") return finish("/login?error=google_conflict", "error=google_conflict");
    if (fromApp) {
      const code = await createAppHandoff(appChallenge, outcome.kind === "login" ? { user: outcome.user } : { profile: outcome.profile });
      return back(`code=${code}`);
    }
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
    if (err instanceof GoogleAuthError && err.code === "unverified_email") return finish("/login?error=google_unverified", "error=google_unverified");
    console.error("[google] sign-in failed", err instanceof Error ? err.message : err);
    return finish("/login?error=google_failed", "error=google_failed");
  }
}

function appPage(link: string) {
  const safe = link.replace(/[^A-Za-z0-9:/?=&_.~%-]/g, "");
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Back to Sinop</title>
<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f5f7f6;color:#0e1116;text-align:center">
<main style="padding:24px"><h1 style="font-size:22px;margin:0 0 8px">Almost done</h1><p style="margin:0 0 20px;color:#5b6470">Taking you back to Sinop.</p>
<a href="${safe}" style="display:inline-block;background:#0f7a65;color:#fff;text-decoration:none;font-weight:600;padding:14px 28px;border-radius:999px">Open Sinop</a></main>
<script>location.href=${JSON.stringify(safe)}</script>`;
  return new NextResponse(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}
