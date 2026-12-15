const encoder = new TextEncoder();

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function getKey(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET || "3rdspace-change-this-secret";
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

// Payload now carries tenantId so every request can be scoped to the
// right business without each route having to look it up separately.
// Colon-joined, so displayName is still allowed to contain colons (kept
// from the original behavior) but tenantId/role must not.
export async function signSession(
  role: string,
  displayName: string,
  tenantId: string,
): Promise<string> {
  const payload = btoa(`${role}:${tenantId}:${displayName}`);
  const key = await getKey();
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload),
  );
  return `${payload}.${bufferToHex(sigBuffer)}`;
}

/**
 * Reads and verifies the 3s_session cookie on a request.
 * Returns the session (role, tenantId, displayName) or null if missing/invalid.
 * Use on routes middleware lets through without auth (e.g. /api/vouchers/*).
 * Structural param type keeps this file free of next/server imports.
 */
export async function requireStaffSession(req: {
  cookies: { get(name: string): { value: string } | undefined };
}) {
  const token = req.cookies.get("3s_session")?.value;
  return token ? verifySession(token) : null;
}

export async function verifySession(
  token: string,
): Promise<{ role: string; tenantId: string; displayName: string } | null> {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const key = await getKey();
    const sigBuffer = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload),
    );
    if (sig !== bufferToHex(sigBuffer)) return null;
    const decoded = atob(payload);
    const [role, tenantId, ...rest] = decoded.split(":");
    const displayName = rest.join(":");
    if (!role || !tenantId || !displayName) return null;
    return { role, tenantId, displayName };
  } catch {
    return null;
  }
}
