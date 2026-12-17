import Image from "next/image";
import Link from "next/link";
import { Logo3D } from "@/components/app/logo-3d";
import { WhatsNew } from "@/components/app/auth/whats-new";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-stage flex min-h-dvh flex-col lg:flex-row">
      <div className="flex flex-col items-center gap-4 px-6 pb-7 pt-10 lg:flex-1 lg:justify-center">
        <Logo3D size={128} />
        <Link href="/" className="mt-4 inline-flex min-h-11 items-center" aria-label="Sinop home">
          <Image src="/brand/wordmark-dark.svg" alt="Sinop" width={104} height={50} priority />
        </Link>
        <div className="w-full max-w-xs">
          <WhatsNew />
        </div>
      </div>
      <div className="auth-card flex-1 rounded-t-[32px] bg-paper px-6 py-8 lg:flex lg:flex-col lg:justify-center lg:rounded-l-[32px] lg:rounded-tr-none">
        <div className="mx-auto w-full max-w-[440px]">{children}</div>
      </div>
    </main>
  );
}
