// Pure checks on what Google tells us. No network, no database: easy to test.

export type GoogleProfile = { sub: string; email: string; name: string; picture?: string };

export class GoogleAuthError extends Error {
  constructor(public code: "bad_token" | "unverified_email") {
    super(code);
  }
}

const ISSUERS = ["https://accounts.google.com", "accounts.google.com"];

/** Reads the payload of a JWT. Safe here ONLY because we got it straight from Google's token endpoint over TLS. */
export function decodeJwtPayload(jwt: string): Record<string, unknown> {
  const parts = jwt.split(".");
  if (parts.length !== 3) throw new GoogleAuthError("bad_token");
  try {
    const json = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!json || typeof json !== "object") throw new Error();
    return json as Record<string, unknown>;
  } catch {
    throw new GoogleAuthError("bad_token");
  }
}

/** Accepts the claims only if they are for OUR app, still valid, and the email is verified by Google. */
export function readGoogleClaims(c: Record<string, unknown>, clientId: string, nowMs = Date.now()): GoogleProfile {
  const exp = typeof c.exp === "number" ? c.exp : 0;
  if (typeof c.iss !== "string" || !ISSUERS.includes(c.iss)) throw new GoogleAuthError("bad_token");
  if (c.aud !== clientId) throw new GoogleAuthError("bad_token");
  if (exp * 1000 <= nowMs) throw new GoogleAuthError("bad_token");
  if (typeof c.sub !== "string" || c.sub.length < 5 || c.sub.length > 64) throw new GoogleAuthError("bad_token");
  const email = typeof c.email === "string" ? c.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !email.includes("@")) throw new GoogleAuthError("bad_token");
  // Without this, anyone could claim an address they don't own.
  if (c.email_verified !== true) throw new GoogleAuthError("unverified_email");
  const name = typeof c.name === "string" ? c.name.replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 80) : "";
  // Only Google's own image host: this address ends up in an <img> on our pages.
  const picture = typeof c.picture === "string" && /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[^\s"'<>]{1,600}$/.test(c.picture) ? c.picture : undefined;
  return { sub: c.sub, email, name, ...(picture ? { picture } : {}) };
}
