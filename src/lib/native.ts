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

// ---- Google sign-in inside the Android app ----
// Google refuses to sign people in inside an app window, so it runs in the phone's browser (a Chrome Custom Tab).
// The browser comes back through the sinop://auth link with a one-time code. The code only works together with a
// secret that never leaves this app (kept in localStorage), so another app that catches the link can't use it.
type BrowserPlugin = { open(o: { url: string }): Promise<void>; close(): Promise<void> };
type AppPlugin = { addListener(e: "appUrlOpen", fn: (r: { url: string }) => void): Promise<Handle>; getLaunchUrl(): Promise<{ url?: string } | undefined> };
const GKEY = "sinop-gverifier";
export const canGoogleNative = () => isNative() && !!cap()?.Plugins?.Browser && !!cap()?.Plugins?.App;

const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

/** SHA-256. Uses the browser's own when available (https pages); a small fallback covers plain-http test setups. */
export async function sha256(data: Uint8Array): Promise<Uint8Array> {
  if (typeof crypto !== "undefined" && crypto.subtle) return new Uint8Array(await crypto.subtle.digest("SHA-256", data as BufferSource));
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const len = data.length;
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  padded.set(data);
  padded[len] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(padded.length - 4, (len * 8) >>> 0);
  dv.setUint32(padded.length - 8, Math.floor((len * 8) / 2 ** 32));
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < padded.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  h.forEach((v, i) => odv.setUint32(i * 4, v));
  return out;
}

/** Opens Google in the phone's browser. Resolves when the browser is opened; the rest happens via `listenForGoogleReturn`. */
export async function startGoogleNative(): Promise<void> {
  const browser = cap()?.Plugins?.Browser as BrowserPlugin | undefined;
  if (!browser) throw new Error("Update the Sinop app to use Google sign-in.");
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = b64url(await sha256(new TextEncoder().encode(verifier)));
  localStorage.setItem(GKEY, verifier);
  await browser.open({ url: `${location.origin}/api/auth/google?app=${challenge}` });
}

function handleReturn(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "sinop:" || u.hostname !== "auth") return false;
  try { void Promise.resolve((cap()?.Plugins?.Browser as BrowserPlugin | undefined)?.close()).catch(() => {}); } catch { /* the browser tab may already be closed */ }
  const err = u.searchParams.get("error");
  const code = u.searchParams.get("code");
  const verifier = localStorage.getItem(GKEY);
  localStorage.removeItem(GKEY);
  if (err) location.href = `/login?error=${encodeURIComponent(err.replace(/[^a-z_]/g, ""))}`;
  else if (code && verifier) location.href = `/api/auth/google/claim?code=${encodeURIComponent(code)}&verifier=${encodeURIComponent(verifier)}`;
  else location.href = "/login?error=google_failed";
  return true;
}

let listening = false;
/**
 * Call on the login / signup page. Registers ONE listener for the life of the page (safe to call again), so a
 * remount can never leave the app without it. Picks up the link when the browser hands control back to the app.
 */
export function listenForGoogleReturn(): void {
  const app = cap()?.Plugins?.App as AppPlugin | undefined;
  if (!app || listening) return;
  listening = true;
  // Capacitor hands back promise-likes that may lack .catch, so always wrap them (an unwrapped call crashed the whole page).
  try {
    Promise.resolve(app.addListener("appUrlOpen", (r) => { handleReturn(r.url); })).catch(() => { listening = false; });
    Promise.resolve(app.getLaunchUrl()).then((r) => r?.url && handleReturn(r.url)).catch(() => {});
  } catch { listening = false; }
}
