import Link from "next/link";
import { Download, Smartphone } from "lucide-react";
import { Container } from "@/components/ui/primitives";

/** Where visitors find the Android app. Sits just above the FAQ. */
export function AppBand() {
  return (
    <section id="app" className="border-t border-line py-14 md:py-16">
      <Container>
        <div className="ticks flex flex-col gap-6 rounded-2xl border border-line bg-mist p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-pandan-50 text-pandan-700">
              <Smartphone className="size-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">Get the Sinop app for Android</p>
              <p className="mt-1 max-w-xl text-[15px] text-muted">Sales, orders and reports on your phone, plus Bluetooth receipt printing. Free for every Sinop account.</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <a
              href="/downloads/sinop-android.apk"
              download
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-pandan-600 px-6 text-[15px] font-semibold text-white transition hover:bg-pandan-700"
            >
              <Download className="size-4" aria-hidden /> Download APK
            </a>
            <Link href="/download" className="inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-paper px-6 text-[15px] font-semibold text-ink-2 transition hover:border-ink/25">
              How to install
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
