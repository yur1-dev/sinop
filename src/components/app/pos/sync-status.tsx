"use client";

import { useState } from "react";
import { AlertTriangle, CloudUpload, WifiOff } from "lucide-react";
import { peso } from "@/lib/money";
import { putQueued, removeQueued } from "@/lib/offline-queue";
import { Button } from "@/components/app/ui/button";
import { Sheet } from "@/components/app/ui/sheet";
import type { useOfflineQueue } from "./use-offline-queue";

const timeText = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** The strip under the register bar: offline notice, sales waiting to sync, and anything the server refused. */
export function SyncStatus({ online, q }: { online: boolean; q: ReturnType<typeof useOfflineQueue> }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState<string | null>(null);
  const { items, pending, failed, syncing, last } = q;

  if (online && items.length === 0 && !(last && last.sent > 0)) return null;

  return (
    <>
      {!online ? (
        <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-[#FFF3D6] px-4 py-2 text-[13px] font-semibold text-[#7a4b00]">
          <WifiOff className="size-4" aria-hidden /> No connection. Sales are saved on this device and sent when you&apos;re back online.
          {items.length > 0 && (
            <button type="button" onClick={() => setOpen(true)} className="min-h-11 underline">
              {items.length} waiting
            </button>
          )}
        </p>
      ) : failed > 0 ? (
        <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 bg-[#FDE8E6] px-4 py-2 text-[13px] font-semibold text-[#8a1c13]">
          <AlertTriangle className="size-4" aria-hidden /> {failed} saved {failed === 1 ? "sale was" : "sales were"} refused by the server.
          <button type="button" onClick={() => setOpen(true)} className="min-h-11 underline">
            Review
          </button>
        </p>
      ) : pending > 0 ? (
        <p role="status" className="flex flex-wrap items-center justify-center gap-x-2 bg-[#E6F4F0] px-4 py-2 text-[13px] font-semibold text-pandan-700">
          <CloudUpload className="size-4" aria-hidden /> {syncing ? "Sending" : "Waiting to send"}: {pending} {pending === 1 ? "sale" : "sales"}
          <button type="button" onClick={() => q.sync()} disabled={syncing} className="min-h-11 underline disabled:opacity-50">
            Send now
          </button>
        </p>
      ) : (
        <p role="status" className="bg-[#E6F4F0] px-4 py-2 text-center text-[13px] font-semibold text-pandan-700">
          {last?.sent} offline {last?.sent === 1 ? "sale" : "sales"} sent. All caught up.
        </p>
      )}

      <Sheet open={open} onClose={() => setOpen(false)} title="Saved on this device" subtitle="Sales made without a connection.">
        <ul className="space-y-3">
          {items.map((o) => (
            <li key={o.clientId} className="rounded-2xl border border-line p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    OFFLINE-{o.localNo} · <span className="tnum">{peso(o.total)}</span>
                  </p>
                  <p className="text-[13px] text-muted">
                    {timeText(o.soldAt)} · {o.input.lines.reduce((s, l) => s + l.qty, 0)} items · {o.input.payment.method}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-semibold ${o.status === "failed" ? "bg-[#FDE8E6] text-[#8a1c13]" : "bg-mist text-muted"}`}>
                  {o.status === "failed" ? "Refused" : "Waiting"}
                </span>
              </div>
              {o.status === "failed" && (
                <>
                  <p className="mt-2 text-[14px] text-[#8a1c13]">{o.error}</p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="ghost" onClick={async () => { await putQueued({ ...o, status: "pending", error: undefined }); q.sync(); }}>
                      Try again
                    </Button>
                    <Button
                      variant="quiet"
                      className="text-danger"
                      onClick={async () => {
                        if (confirm !== o.clientId) return setConfirm(o.clientId);
                        await removeQueued(o.clientId);
                        setConfirm(null);
                      }}
                    >
                      {confirm === o.clientId ? "Tap again to discard this sale" : "Discard"}
                    </Button>
                  </div>
                </>
              )}
            </li>
          ))}
          {items.length === 0 && <li className="text-[15px] text-muted">Nothing waiting.</li>}
        </ul>
      </Sheet>
    </>
  );
}
