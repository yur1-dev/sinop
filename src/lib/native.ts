"use client";

// Bridge to the Sinop Android app (a Capacitor shell that loads this web app).
// Inside the app, Capacitor injects `window.Capacitor` with the native plugins; in a normal browser none of this exists
// and every function here reports "not available", so the web app keeps using the browser's print dialog.
import { kitchenBytes, receiptBytes, toBase64, type PaperWidth } from "./sinop-escpos";
import type { ReceiptData } from "@/types/pos";

type Handle = { remove: () => Promise<void> | void };
type PrinterPlugin = {
  startScan(): Promise<void>;
  stopScan(): Promise<void>;
  connect(o: { address: string }): Promise<{ name?: string; address?: string } | null>;
  isConnected(): Promise<{ state: boolean } | boolean>;
  begin(): Promise<void>;
  raw(o: { data: string }): Promise<void>;
  write(): Promise<void>;
  addListener(event: "discoverDevices", fn: (r: { devices: { name?: string; address: string }[] }) => void): Promise<Handle>;
};
type Cap = { isNativePlatform?: () => boolean; Plugins?: Record<string, unknown> };

const cap = (): Cap | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { Capacitor?: Cap }).Capacitor);
export const isNative = () => !!cap()?.isNativePlatform?.();
const printer = () => cap()?.Plugins?.CapacitorThermalPrinter as PrinterPlugin | undefined;
export const canBluetoothPrint = () => isNative() && !!printer();

export type SavedPrinter = { name: string; address: string; paper: PaperWidth };
const KEY = "sinop-printer";

export function getSavedPrinter(): SavedPrinter | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && typeof v.address === "string" && /^[0-9A-Fa-f:]{17}$/.test(v.address) && (v.paper === 58 || v.paper === 80)) return { name: String(v.name ?? v.address).slice(0, 60), address: v.address, paper: v.paper };
  } catch { /* corrupted: treat as none */ }
  return null;
}
export const savePrinter = (p: SavedPrinter) => localStorage.setItem(KEY, JSON.stringify(p));
export const forgetPrinter = () => localStorage.removeItem(KEY);

/** Looks for printers for a few seconds. Calls `onFound` with the list so far. Resolves when the scan stops. */
export async function scanPrinters(onFound: (list: { name: string; address: string }[]) => void, ms = 8000): Promise<void> {
  const p = printer();
  if (!p) throw new Error("This only works in the Sinop Android app.");
  const seen = new Map<string, string>();
  const h = await p.addListener("discoverDevices", (r) => {
    for (const d of r.devices ?? []) if (d.address) seen.set(d.address, d.name || d.address);
    onFound([...seen].map(([address, name]) => ({ address, name })));
  });
  try {
    await p.startScan();
    await new Promise((r) => setTimeout(r, ms));
  } finally {
    try { await p.stopScan(); } catch { /* already stopped */ }
    await h.remove();
  }
}

async function ensureConnected(sp: SavedPrinter) {
  const p = printer();
  if (!p) throw new Error("Bluetooth printing only works in the Sinop Android app.");
  const c = await p.isConnected().catch(() => false);
  if (!(typeof c === "boolean" ? c : c.state)) {
    const d = await p.connect({ address: sp.address });
    if (!d) throw new Error(`Couldn't connect to ${sp.name}. Is it on and close by?`);
  }
  return p;
}

async function send(bytes: Uint8Array, sp: SavedPrinter) {
  const p = await ensureConnected(sp);
  await p.begin();
  await p.raw({ data: toBase64(bytes) });
  await p.write();
}

export async function printReceiptBluetooth(kind: "receipt" | "kitchen", data: ReceiptData, sp: SavedPrinter) {
  await send(kind === "kitchen" ? kitchenBytes(data, sp.paper) : receiptBytes(data, sp.paper), sp);
}

/** A short page that shows the printer works and how wide it prints. */
export async function printTest(sp: SavedPrinter) {
  const w = sp.paper === 58 ? 32 : 48;
  const enc = (s: string) => Array.from(s, (c) => c.charCodeAt(0));
  const bytes = Uint8Array.from([0x1b, 0x40, 0x1b, 0x61, 1, ...enc("SINOP\n"), ...enc("Printer test OK\n"), 0x1b, 0x61, 0, ...enc(`${"-".repeat(w)}\n`), ...enc(`${"1234567890".repeat(5).slice(0, w)}\n`), 0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00]);
  await send(bytes, sp);
}
