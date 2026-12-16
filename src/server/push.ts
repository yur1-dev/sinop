import { createSign } from "node:crypto";
import { db, oid, type PushTokenDoc } from "./models";

// Push notifications through Firebase Cloud Messaging (HTTP v1). Needs a Firebase service account in the environment:
//   SINOP_FCM_SERVICE_ACCOUNT = the service-account JSON, as one line.
// Without it every function here does nothing, so the app works the same (the owner just doesn't get a phone alert).

type Account = { project_id: string; client_email: string; private_key: string };
let cachedAccount: Account | null | undefined;
let cachedToken: { value: string; exp: number } | null = null;

function account(): Account | null {
  if (cachedAccount !== undefined) return cachedAccount;
  try {
    const raw = process.env.SINOP_FCM_SERVICE_ACCOUNT;
    const a = raw ? (JSON.parse(raw) as Account) : null;
    cachedAccount = a && a.project_id && a.client_email && a.private_key ? a : null;
  } catch {
    console.error("[push] SINOP_FCM_SERVICE_ACCOUNT is not valid JSON");
    cachedAccount = null;
  }
  return cachedAccount;
}

export const pushConfigured = () => !!account();

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

async function accessToken(a: Account): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.exp - 60 > now) return cachedToken.value;
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64url(JSON.stringify({ iss: a.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
  const sig = createSign("RSA-SHA256").update(`${head}.${claim}`).sign(a.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claim}.${sig}` }),
  });
  if (!res.ok) throw new Error(`token exchange failed (${res.status})`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: j.access_token, exp: now + j.expires_in };
  return j.access_token;
}

/** Tell every signed-in phone of this business. Never throws: a notification problem must not break an order. */
export async function notifyBusiness(businessId: string, title: string, body: string, path = "/app/online"): Promise<void> {
  try {
    const a = account();
    if (!a) return;
    const { PushToken } = await db();
    const bid = oid(businessId);
    const tokens = await PushToken.find({ businessId: bid }).limit(20).lean<PushTokenDoc[]>();
    if (tokens.length === 0) return;
    const bearer = await accessToken(a);
    await Promise.all(
      tokens.map(async (t) => {
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${a.project_id}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token: t.token,
              notification: { title, body },
              data: { path },
              android: { priority: "HIGH", notification: { channel_id: "orders", sound: "default" } },
            },
          }),
        });
        // A phone that uninstalled the app: forget its token.
        if (res.status === 404 || res.status === 400) await PushToken.deleteOne({ businessId: bid, token: t.token });
      }),
    );
  } catch (err) {
    console.error("[push] failed", err);
  }
}
