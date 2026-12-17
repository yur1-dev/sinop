// Small, dependency-free input checks for Server Actions. Every value from a
// form is untrusted: trim, cap length, and check shape before it touches the DB.

export function str(v: FormDataEntryValue | null, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

export function email(v: FormDataEntryValue | null): string | null {
  const s = str(v, 254).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

export function password(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v : "";
  return s.length >= 10 && s.length <= 200 ? s : null;
}

export function pin(v: FormDataEntryValue | null): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return /^\d{4,6}$/.test(s) ? s : null;
}

/** A PIN being set now: exactly 4 digits. `pin` above still reads older, longer ones at sign-in. */
export function newPin(v: FormDataEntryValue | null): string | null {
  const s = pin(v);
  return s?.length === 4 ? s : null;
}

/** Rejects PINs like 0000, 1234, 4321 that anyone would try first. */
export function weakPin(p: string): boolean {
  if (/^(\d)\1+$/.test(p)) return true;
  const up = "0123456789012345";
  const down = "9876543210987654";
  return up.includes(p) || down.includes(p);
}

export function isObjectId(v: string): boolean {
  return /^[a-f0-9]{24}$/i.test(v);
}

export function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "shop"
  );
}

export type ActionState = { ok?: boolean; error?: string; message?: string; fields?: Record<string, string> };

/** Non-secret form values to send back on error, so the form is refilled (React 19 resets forms after an action). */
export function keep(form: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, str(form.get(k), 240)]));
}

/** An error whose message is safe to show the user. Anything else becomes a generic message. */
export class UserError extends Error {}

export async function safeAction(fn: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await fn()) ?? { ok: true };
  } catch (err) {
    // redirect() / notFound() work by throwing; let Next handle them.
    if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_")) throw err;
    if (err instanceof UserError) return { error: err.message };
    console.error("[action]", err);
    return { error: "Something went wrong. Please try again." };
  }
}

/** "120", "120.5", "1,250.00", "₱99" -> centavos. null if not a valid amount. */
export function pesos(v: FormDataEntryValue | null, max = 100_000): number | null {
  const s = typeof v === "string" ? v.replace(/[₱,\s]/g, "") : "";
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  const c = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return c <= max * 100 ? c : null;
}

export const SWATCHES = ["#E8F7F2", "#FDF1DC", "#FDE8E8", "#E7EEFC", "#EFEBFD", "#F5F7F6", "#FFF6CC", "#E6F4EA"];

export type CallResult<T> = ({ ok: true } & T) | { ok: false; error: string };

/** Like safeAction, for Server Actions called with an object instead of a form. */
export async function safeCall<T extends object>(fn: () => Promise<T>): Promise<CallResult<T>> {
  try {
    return { ok: true, ...(await fn()) };
  } catch (err) {
    if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_")) throw err;
    if (err instanceof UserError) return { ok: false, error: err.message };
    console.error("[action]", err);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
