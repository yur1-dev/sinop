import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Download, Smartphone } from "lucide-react";
import { Container, Label } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Get the Android app",
  description: "Download the Sinop app for Android. Sales, orders and reports on your phone, plus Bluetooth receipt printing.",
  alternates: { canonical: "/download" },
};

const STEPS = [
  ["Download", "Tap Download APK on your Android phone. The file is about 5 MB."],
  ["Open the file", "When it finishes, tap Open. If Android asks, allow installs from your browser or Files app, just for this one."],
  ["Log in", "Open Sinop and log in with your email, or tap Continue with Google."],
];

export default function DownloadPage() {
  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line">
        <Container className="flex h-16 items-center justify-between">
          <Link href="/" aria-label="Sinop home">
            <Image src="/brand/lockup-light.svg" alt="Sinop" width={120} height={34} className="h-8 w-auto" />
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center text-[14px] font-semibold text-pandan-600 hover:underline">
            Log in on the web
          </Link>
        </Container>
      </header>

      <Container className="py-14 sm:py-20">
        <Label>Android</Label>
        <h1 className="mt-5 max-w-[14ch] font-display text-[clamp(2.4rem,6vw,4.4rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-balance">
          Sinop on your phone.
        </h1>
        <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-ink-2">
          Check today&rsquo;s sales, run the register, take online orders and print receipts over Bluetooth. Your business account works the same on the web and in the app.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_1fr]">
          <div className="ticks rounded-2xl border border-line bg-mist p-6 sm:p-8">
            <span className="inline-flex size-12 items-center justify-center rounded-xl bg-pandan-50 text-pandan-700">
              <Smartphone className="size-6" aria-hidden />
            </span>
            <p className="mt-5 font-display text-[22px] font-semibold tracking-[-0.02em]">Sinop for Android</p>
            <p className="mt-1 text-[14px] text-muted">Android 7 or newer · about 5 MB · free</p>
            <a
              href="/downloads/sinop-android.apk"
              download
              className="mt-6 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-pandan-600 px-8 text-[16px] font-semibold text-white transition hover:bg-pandan-700 sm:w-auto"
            >
              <Download className="size-5" aria-hidden /> Download APK
            </a>
            <p className="mt-4 text-[13px] text-subtle">iPhone? Open sinop on Safari and use Add to Home Screen for now.</p>
          </div>

          <ol className="space-y-5">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="flex gap-4">
                <span className="label !text-ink pt-1">0{i + 1}</span>
                <div>
                  <p className="text-[17px] font-semibold">{title}</p>
                  <p className="mt-1 text-[15px] text-muted">{body}</p>
                </div>
              </li>
            ))}
            <li className="border-t border-line pt-5 text-[14px] text-muted">
              Android shows a warning for apps installed outside Google Play. That is normal for this download. A Play Store version is planned.
            </li>
          </ol>
        </div>
      </Container>
    </div>
  );
}
