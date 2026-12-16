"use client";

import { useEffect, useState } from "react";
import { Download, Smartphone } from "lucide-react";
import { isNative } from "@/lib/native";

const FILE = "/downloads/sinop-android.apk";

/** "Get the Android app". Hidden inside the app itself (they already have it). */
export function AppDownload() {
  const [native, setNative] = useState(false);
  useEffect(() => setNative(isNative()), []);
  if (native) return <p className="text-[14px] text-muted">You&rsquo;re using the Android app.</p>;
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-pandan-50 text-pandan-700">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">Sinop for Android</p>
          <p className="mt-0.5 text-[14px] text-muted">Orders and sales on your phone, Google sign-in, and Bluetooth receipt printing.</p>
        </div>
      </div>
      <a
        href={FILE}
        download
        className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-pandan-600 px-6 text-[15px] font-semibold text-white transition hover:bg-pandan-700"
      >
        <Download className="size-4" aria-hidden /> Download APK
      </a>
      <ol className="list-decimal space-y-1 pl-5 text-[13px] text-muted sm:basis-full">
        <li>Open the downloaded file on your phone.</li>
        <li>If Android asks, allow installs from your browser or files app.</li>
        <li>Open Sinop and log in, or tap Continue with Google.</li>
      </ol>
    </div>
  );
}
