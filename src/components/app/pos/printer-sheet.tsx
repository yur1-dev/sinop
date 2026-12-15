"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { canBluetoothPrint, forgetPrinter, getSavedPrinter, printTest, savePrinter, scanPrinters, type SavedPrinter } from "@/lib/native";
import type { PaperWidth } from "@/lib/sinop-escpos";
import { Button } from "@/components/app/ui/button";
import { Banner } from "@/components/app/ui/feedback";
import { Sheet } from "@/components/app/ui/sheet";
import { Segmented } from "@/components/app/ui/controls";

/** True once we know we're inside the Android app (never during server render, so the markup matches). */
export function useCanBluetoothPrint() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(canBluetoothPrint()), []);
  return ok;
}

/** Top-bar button + sheet to pick the Bluetooth receipt printer. Only shown inside the Android app. */
export function PrinterButton() {
  const ok = useCanBluetoothPrint();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<SavedPrinter | null>(null);
  useEffect(() => setSaved(getSavedPrinter()), [open]);
  if (!ok) return null;
  return (
    <>
      <Button variant="ghost" size="md" onClick={() => setOpen(true)} className="min-h-11" aria-label="Receipt printer">
        <Printer className="size-4" aria-hidden /> <span className="hidden sm:inline">{saved ? saved.name : "Printer"}</span>
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Receipt printer" subtitle="Turn on your Bluetooth printer, then search.">
        {open && <PrinterPicker onChange={setSaved} />}
      </Sheet>
    </>
  );
}

function PrinterPicker({ onChange }: { onChange: (p: SavedPrinter | null) => void }) {
  const [saved, setSaved] = useState<SavedPrinter | null>(getSavedPrinter());
  const [paper, setPaper] = useState<PaperWidth>(saved?.paper ?? 58);
  const [found, setFound] = useState<{ name: string; address: string }[]>([]);
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const update = (p: SavedPrinter | null) => { setSaved(p); onChange(p); };
  async function scan() {
    setScanning(true);
    setMsg(null);
    setFound([]);
    try {
      await scanPrinters(setFound);
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't search. Allow Bluetooth for Sinop and try again." });
    } finally {
      setScanning(false);
    }
  }
  async function test(p: SavedPrinter) {
    setMsg(null);
    try {
      await printTest(p);
      setMsg({ ok: true, text: "Sent a test page." });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't print. Check the printer is on." });
    }
  }
  function choose(d: { name: string; address: string }) {
    const p = { name: d.name, address: d.address, paper };
    savePrinter(p);
    update(p);
    void test(p);
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-[14px] font-medium">Paper width</p>
        <Segmented
          label="Paper width"
          value={String(paper) as "58" | "80"}
          onChange={(v) => { const w = Number(v) as PaperWidth; setPaper(w); if (saved) { const p = { ...saved, paper: w }; savePrinter(p); update(p); } }}
          options={[{ value: "58", label: "58 mm (small)" }, { value: "80", label: "80 mm" }]}
        />
      </div>
      {saved && (
        <div className="rounded-2xl border border-line p-4">
          <p className="text-[13px] text-muted">Using</p>
          <p className="text-[16px] font-semibold">{saved.name}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="soft" onClick={() => test(saved)}>Print test page</Button>
            <Button variant="ghost" onClick={() => { forgetPrinter(); update(null); }}>Forget</Button>
          </div>
        </div>
      )}
      <Button onClick={scan} disabled={scanning} className="w-full">{scanning ? "Searching…" : saved ? "Choose a different printer" : "Search for printers"}</Button>
      {found.length > 0 && (
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {found.map((d) => (
            <li key={d.address}>
              <button type="button" onClick={() => choose(d)} className="flex min-h-14 w-full items-center justify-between gap-3 px-4 text-left">
                <span className="min-w-0 truncate text-[15px] font-medium">{d.name}</span>
                <span className="shrink-0 text-[12px] text-muted">{d.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!scanning && found.length === 0 && !msg && <p className="text-[13px] text-muted">Printers must be paired in your phone&apos;s Bluetooth settings first if they don&apos;t show up here.</p>}
      {msg && <Banner status={msg.ok ? "success" : "danger"} title={msg.text} />}
    </div>
  );
}
