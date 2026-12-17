"use client";

import { useEffect, useState } from "react";
import { canGoogleNative, isNative, listenForGoogleReturn, startGoogleNative } from "@/lib/native";

const cls =
  "inline-flex h-12 w-full select-none items-center justify-center gap-3 rounded-full border border-line bg-paper text-[15px] font-semibold text-ink transition duration-150 hover:border-pandan-600/40 hover:bg-mist active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pandan-600 disabled:opacity-60";

const Logo = () => (
  <svg aria-hidden viewBox="0 0 48 48" className="size-5">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z" />
    <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

/**
 * "Continue with Google". On the web it is a plain link (the whole sign-in happens on Google's page and comes back).
 * Inside the Android app Google refuses embedded windows, so it opens Google in the phone's browser and the browser
 * returns to the app through a link (see lib/native.ts).
 */
export function GoogleButton({ label = "Continue with Google", divider = true }: { label?: string; divider?: boolean }) {
  const [native, setNative] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const n = isNative();
    setNative(n);
    if (n) listenForGoogleReturn();
  }, []);

  // An older app build without the browser plugin: hide the button instead of showing one that can't work.
  if (native && !canGoogleNative()) return null;

  return (
    <>
      {native ? (
        <>
          <button
            type="button"
            disabled={busy}
            className={cls}
            onClick={async () => {
              setErr("");
              setBusy(true);
              try {
                await startGoogleNative();
              } catch (e) {
                setErr(e instanceof Error ? e.message : "Couldn't open Google. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Logo />
            {label}
          </button>
          {err && <p role="alert" className="text-center text-[13px] font-medium text-[#a3242a]">{err}</p>}
        </>
      ) : (
        <a href="/api/auth/google" className={cls}>
          <Logo />
          {label}
        </a>
      )}
      {divider && (
        <div className="relative my-1 flex items-center gap-3 text-[12px] font-medium uppercase tracking-wide text-subtle" role="separator">
          <span className="h-px flex-1 bg-line" />
          or with email
          <span className="h-px flex-1 bg-line" />
        </div>
      )}
    </>
  );
}
