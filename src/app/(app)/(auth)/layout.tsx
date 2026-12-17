import Image from "next/image";
import Link from "next/link";
import { Logo3D } from "@/components/app/logo-3d";
import { WhatsNew } from "@/components/app/auth/whats-new";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-stage flex min-h-dvh flex-col overflow-x-clip lg:flex-row">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-6">
        <Logo3D size={112} />
        <Link href="/" className="mt-2 inline-flex min-h-11 items-center" aria-label="Sinop home">
          <Image src="/brand/wordmark-dark.svg" alt="Sinop" width={104} height={50} priority />
        </Link>
        <div className="w-full max-w-xs">
          <WhatsNew />
        </div>
      </div>
      <div className="auth-card rounded-t-[32px] bg-paper px-6 pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:flex lg:flex-1 lg:flex-col lg:justify-center lg:rounded-l-[32px] lg:rounded-tr-none">
        <div className="mx-auto w-full max-w-[440px]">{children}</div>
      </div>
    </main>
  );
}
