import { db } from "./models";

/**
 * Fixed-window failure counter stored in Mongo (TTL cleans it up).
 * Call isLocked() before checking a password/PIN, fail() after a wrong one, clear() after success.
 */
export async function isLocked(key: string, max: number): Promise<boolean> {
  const { LoginAttempt } = await db();
  const row = await LoginAttempt.findOne({ key, expiresAt: { $gt: new Date() } }).lean<{ count: number }>();
  return !!row && row.count >= max;
}

export async function fail(key: string, windowMs: number): Promise<void> {
  const { LoginAttempt } = await db();
  const now = new Date();
  const res = await LoginAttempt.updateOne({ key, expiresAt: { $gt: now } }, { $inc: { count: 1 } });
  if (res.matchedCount === 0) {
    await LoginAttempt.updateOne(
      { key },
      { $set: { count: 1, expiresAt: new Date(now.getTime() + windowMs) } },
      { upsert: true },
    );
  }
}

export async function clear(key: string): Promise<void> {
  const { LoginAttempt } = await db();
  await LoginAttempt.deleteOne({ key });
}
