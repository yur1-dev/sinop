"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Delete } from "lucide-react";
import { pinLogin } from "@/server/actions/pos";
import { SubmitButton } from "@/components/app/ui/form";

type Member = { id: string; name: string };

/** Register lock screen: pick your name, enter your PIN on a big keypad. */
export function PinLock({ registerName, staff }: { registerName: string; staff: Member[] }) {
  const [who, setWho] = useState<Member | null>(staff.length === 1 ? staff[0] : null);
  const [pin, setPin] = useState("");
  const [state, action, checking] = useActionState(pinLogin, {});
  const [long, setLong] = useState(false); // PINs made before the 4-digit rule
  const max = long ? 6 : 4;
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!long && pin.length === 4) form.current?.requestSubmit();
  }, [pin, long]);

  useEffect(() => {
    if (state.error) setPin("");
  }, [state]);

  useEffect(() => {
    if (!who) return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) setPin((p) => (p.length < max ? p + e.key : p));
      if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [who, max]);

  if (staff.length === 0) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-night-2 p-7 text-center">
        <h1 className="font-display text-[22px] font-semibold">No staff yet</h1>
        <p className="mt-2 text-[15px] text-white/65">Add cashiers and their PINs in the back office under Staff.</p>
      </div>
    );
  }

  if (!who) {
    return (
      <div className="w-full max-w-xl">
        <p className="text-center font-mono text-[12px] uppercase tracking-[0.08em] text-mint">{registerName}</p>
        <h1 className="mt-2 text-center font-display text-[28px] font-semibold tracking-[-0.03em]">Who&apos;s on the counter?</h1>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {staff.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setWho(s)}
                className="flex h-[88px] w-full flex-col items-center justify-center gap-1 rounded-2xl border border-white/[0.08] bg-night-2 text-[16px] font-semibold transition hover:border-mint/40 active:scale-[0.98]"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-white/[0.08] font-display">{s.name.slice(0, 1).toUpperCase()}</span>
                <span className="max-w-full truncate px-2">{s.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return (
    <form ref={form} action={action} className="w-full max-w-[340px]">
      <input type="hidden" name="staffId" value={who.id} />
      <input type="hidden" name="pin" value={pin} />
      <p className="text-center font-mono text-[12px] uppercase tracking-[0.08em] text-mint">{registerName}</p>
      <h1 className="mt-2 text-center font-display text-[26px] font-semibold tracking-[-0.03em]">Hi, {who.name.split(" ")[0]}. Enter your PIN</h1>

      <div className="mt-4 flex h-6 justify-center gap-3" aria-live="polite" aria-label={`${pin.length} digits entered`}>
        {Array.from({ length: max }).map((_, i) => (
          <span key={i} className={`size-3.5 rounded-full transition ${i < pin.length ? "bg-mint" : "bg-white/15"}`} />
        ))}
      </div>
      <p role="alert" className="mt-3 h-5 text-center text-[14px] font-medium text-[#ff8f8f]">
        {state.error}
      </p>

      <div className="mt-3 grid grid-cols-3 gap-3">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setPin((p) => (p.length < max ? p + k : p))}
            className="h-[clamp(52px,8.4dvh,72px)] rounded-2xl bg-night-2 font-display text-[26px] font-semibold transition hover:bg-night-3 active:scale-95"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setWho(staff.length === 1 ? who : null);
            setPin("");
          }}
          className="h-[clamp(52px,8.4dvh,72px)] rounded-2xl text-[14px] font-semibold text-white/60 transition hover:bg-night-2"
        >
          {staff.length === 1 ? "Clear" : "Back"}
        </button>
        <button
          type="button"
          onClick={() => setPin((p) => (p.length < max ? p + "0" : p))}
          className="h-[clamp(52px,8.4dvh,72px)] rounded-2xl bg-night-2 font-display text-[26px] font-semibold transition hover:bg-night-3 active:scale-95"
        >
          0
        </button>
        <button
          type="button"
          aria-label="Delete digit"
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="flex h-[clamp(52px,8.4dvh,72px)] items-center justify-center rounded-2xl text-white/70 transition hover:bg-night-2"
        >
          <Delete className="size-6" />
        </button>
      </div>
      {long && (
        <div className={pin.length >= 4 ? "" : "pointer-events-none opacity-40"}>
          <SubmitButton size="xl" className="mt-4 w-full">
            Unlock
          </SubmitButton>
        </div>
      )}
      <button type="button" onClick={() => { setLong(!long); setPin(""); }} className="mx-auto mt-3 block min-h-11 px-4 text-[13px] text-white/55 underline">
        {checking ? "Checking…" : long ? "My PIN has 4 digits" : "My old PIN is longer"}
      </button>
    </form>
  );
}
