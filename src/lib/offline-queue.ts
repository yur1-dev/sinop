// Sales rung up with no connection are kept on this device (IndexedDB) and sent when the connection returns.
// Safe to retry: every order has a clientId and the server returns the same order for the same id.
import type { PlaceOrderInput, PlaceOrderResult, ReceiptData } from "@/types/pos";

export type QueuedOrder = {
  clientId: string;
  registerId: string;
  input: PlaceOrderInput;
  soldAt: string;
  /** The "OFFLINE-n" number printed on the temporary slip. */
  localNo: number;
  total: number;
  status: "pending" | "failed";
  error?: string;
  receipt: ReceiptData;
};

const DB = "sinop-pos";
const STORE = "queue";
const EVENT = "sinop-queue";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "clientId" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

const changed = () => window.dispatchEvent(new Event(EVENT));

export async function listQueued(registerId: string): Promise<QueuedOrder[]> {
  const all = await run<QueuedOrder[]>("readonly", (s) => s.getAll());
  return all.filter((o) => o.registerId === registerId).sort((a, b) => a.soldAt.localeCompare(b.soldAt));
}

export async function putQueued(o: QueuedOrder) {
  await run("readwrite", (s) => s.put(o));
  changed();
}

export async function removeQueued(clientId: string) {
  await run("readwrite", (s) => s.delete(clientId));
  changed();
}

/** Counter for the temporary slip numbers, per register. Never reused, even after a sync. */
export function nextLocalNo(registerId: string): number {
  const key = `sinop-offline-no:${registerId}`;
  const n = Number(localStorage.getItem(key) || "0") + 1;
  localStorage.setItem(key, String(n));
  return n;
}

export const QUEUE_EVENT = EVENT;

let flushing = false;
export type FlushResult = { sent: number; failed: number; stopped: "network" | "locked" | null };

/** Sends waiting sales oldest first. A network error stops quietly (try again later); a refused sale is marked for the owner to look at. */
export async function flushQueue(registerId: string, send: (i: PlaceOrderInput) => Promise<PlaceOrderResult>): Promise<FlushResult> {
  const out: FlushResult = { sent: 0, failed: 0, stopped: null };
  if (flushing) return out;
  flushing = true;
  try {
    for (const o of await listQueued(registerId)) {
      if (o.status === "failed") continue;
      let res: PlaceOrderResult;
      try {
        res = await send(o.input);
      } catch {
        out.stopped = "network";
        break;
      }
      if (res.ok) {
        await removeQueued(o.clientId);
        out.sent++;
      } else if (/locked|PIN/i.test(res.error)) {
        out.stopped = "locked";
        break;
      } else {
        await putQueued({ ...o, status: "failed", error: res.error });
        out.failed++;
      }
    }
  } finally {
    flushing = false;
  }
  return out;
}
