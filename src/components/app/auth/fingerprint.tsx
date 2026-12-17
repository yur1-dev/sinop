"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint } from "lucide-react";
import { enrollFingerprint, unlockWithFingerprint } from "@/server/actions/owner-fingerprint";
import { Button } from "@/components/app/ui/button";
import { Banner } from "@/components/app/ui/feedback";

type Plugin = {
  status(): Promise<{ available: boolean; saved: boolean }>;
  save(o: { secret: string }): Promise<void>;
  read(): Promise<{ secret: string }>;
  clear(): Promise<void>;
};

// Only the Android app has this. In a browser, or an older app version, nothing is shown.
const plugin = () => (window as unknown as { Capacitor?: { Plugins?: { SinopFingerprint?: Plugin } } }).Capacitor?.Plugins?.SinopFingerprint;

function useFingerprint() {
  const [state, setState] = useState<{ available: boolean; saved: boolean } | null>(null);
  const refresh = useCallback(() => {
    plugin()
      ?.status()
      .then(setState)
      .catch(() => setState(null));
  }, []);
  useEffect(refresh, [refresh]);
  return { state, refresh };
}

/** On the owner PIN screen: asks for the fingerprint right away, with the PIN still there as a fallback. */
export function FingerprintUnlock({ next }: { next: string }) {
  const router = useRouter();
  const { state } = useFingerprint();
  const [error, setError] = useState("");
  const asked = useRef(false);

  const unlock = useCallback(async () => {
    setError("");
    let secret: string;
    try {
      secret = (await plugin()!.read()).secret;
    } catch {
      return; // cancelled: the PIN boxes are right there
    }
    const res = await unlockWithFingerprint(secret);
    if (res.ok) router.replace(next);
    else {
      setError(res.error);
      plugin()?.clear();
    }
  }, [next, router]);

  useEffect(() => {
    if (!state?.saved || asked.current) return;
    asked.current = true;
    unlock();
  }, [state, unlock]);

  if (!state?.saved && !error) return null;
  return (
    <div className="mb-4 space-y-3">
      {error && <Banner status="danger" title={error} />}
      {state?.saved && !error && (
        <Button type="button" variant="ghost" size="lg" className="w-full" onClick={unlock}>
          <Fingerprint className="size-5" aria-hidden /> Use fingerprint
        </Button>
      )}
    </div>
  );
}

/** In Settings: turn fingerprint unlock on or off for this phone. */
export function FingerprintSetting() {
  const { state, refresh } = useFingerprint();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!state?.available) return null;

  async function turnOn() {
    setBusy(true);
    setError("");
    try {
      const res = await enrollFingerprint();
      if (!res.ok) return setError(res.error);
      await plugin()!.save({ secret: res.secret });
      refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't turn it on.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 max-w-sm space-y-3">
      {error && <Banner status="danger" title={error} />}
      <Button
        type="button"
        variant="ghost"
        size="lg"
        className="w-full"
        disabled={busy}
        onClick={state.saved ? () => plugin()!.clear().then(refresh) : turnOn}
      >
        <Fingerprint className="size-5" aria-hidden /> {state.saved ? "Turn off fingerprint on this phone" : "Unlock with fingerprint on this phone"}
      </Button>
    </div>
  );
}
