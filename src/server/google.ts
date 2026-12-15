import { createHash, randomBytes } from "node:crypto";
import { decodeJwtPayload, readGoogleClaims, type GoogleProfile } from "./google-claims";

// Sign in with Google (OAuth 2.0 code flow + PKCE), written directly so there is no third-party auth library to trust.
// Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Without them the Google button is simply hidden.

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

export const OAUTH_COOKIE = "sinop_oauth";
export const GSIGNUP_COOKIE = "sinop_gsignup";

export function googleConfigured(): boolean {
  return !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;
}

/** Must match, character for character, an "Authorized redirect URI" in Google Cloud. */
export function redirectUri(origin: string): string {
  const base = (process.env.SINOP_APP_URL || origin).replace(/\/+$/, "");
  return `${base}/api/auth/google/callback`;
}

export function newOAuthState() {
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  return { state, verifier };
}

export function authorizationUrl(origin: string, state: string, verifier: string): string {
  const u = new URL(AUTH_URL);
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return u.toString();
}

/** Trades the one-time code for the person's verified Google profile. Throws on anything unexpected. */
export async function profileFromCode(origin: string, code: string, verifier: string): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri(origin),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`token exchange failed (${res.status})`);
  const j = (await res.json()) as { id_token?: string };
  if (!j.id_token) throw new Error("no id_token");
  return readGoogleClaims(decodeJwtPayload(j.id_token), clientId);
}
