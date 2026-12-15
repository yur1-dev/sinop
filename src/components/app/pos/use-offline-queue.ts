"use client";

import { useCallback, useEffect, useState } from "react";
import { flushQueue, listQueued, QUEUE_EVENT, type FlushResult, type QueuedOrder } from "@/lib/offline-queue";
import { placeOrder } from "@/server/actions/register";

/** Waiting sales for this register, kept fresh, and a function that sends them. */
export function useOfflineQueue(registerId: string) {
  const [items, setItems] = useState<QueuedOrder[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [last, setLast] = useState<FlushResult | null>(null);

  const refresh = useCallback(async () => {
    try {
      setItems(await listQueued(registerId));
    } catch {
      setItems([]);
    }
  }, [registerId]);

  const sync = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) return null;
    setSyncing(true);
    try {
      const r = await flushQueue(registerId, placeOrder);
      if (r.sent || r.failed || r.stopped) setLast(r);
      return r;
    } finally {
      setSyncing(false);
      refresh();
    }
  }, [registerId, refresh]);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener(QUEUE_EVENT, onChange);
    return () => window.removeEventListener(QUEUE_EVENT, onChange);
  }, [refresh]);

  // Try on load, when the connection returns, and every 20 s while something is waiting.
  useEffect(() => {
    sync();
    const on = () => sync();
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [sync]);
  const waiting = items.some((o) => o.status === "pending");
  useEffect(() => {
    if (!waiting) return;
    const t = window.setInterval(() => sync(), 20_000);
    return () => window.clearInterval(t);
  }, [waiting, sync]);

  return { items, pending: items.filter((o) => o.status === "pending").length, failed: items.filter((o) => o.status === "failed").length, syncing, last, sync, refresh };
}
