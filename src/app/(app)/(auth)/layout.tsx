import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-mist px-4 py-10">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-mint/25 blur-3xl" />
      <Link href="/" className="relative mb-8 inline-flex" aria-label="Sinop home">
        <Image src="/brand/lockup-light.svg" alt="Sinop" width={128} height={36} priority />
      </Link>
      <div className="relative w-full max-w-[440px] rounded-2xl border border-line bg-paper p-6 shadow-[0_30px_60px_-40px_rgba(14,17,22,0.35)] sm:p-8">
        {children}
      </div>
    </main>
  );
}
