import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/server/models";
import { getDevice, getUser, ownerLocked } from "@/server/session";
import { logout } from "@/server/actions/auth";
import { OwnerPinForm, UnlockForm } from "@/components/app/auth/owner-pin-forms";
import { FingerprintUnlock } from "@/components/app/auth/fingerprint";
import { SubmitButton } from "@/components/app/ui/form";

export const metadata = { title: "Owner PIN" };
export const dynamic = "force-dynamic";

export default async function UnlockPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [u, device, sp] = await Promise.all([getUser(), getDevice(), searchParams]);
  if (!u) redirect("/login");
  const next = sp.next === "/pos" || sp.next === "/app/staff" || sp.next === "/app/billing" ? sp.next : "/app";
  const { User } = await db();
  const hasPin = !!(await User.findById(u.userId).select("+pinHash").lean<{ pinHash?: string }>())?.pinHash;
  if (hasPin && !(await ownerLocked(u))) redirect(next);
  if (!hasPin && device?.businessId !== u.businessId && next === "/app") redirect("/app/settings");

  const quiet = "text-white/70 hover:bg-white/[0.06] hover:text-white";
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-night px-4 py-10 text-white">
      <Image src="/brand/lockup-dark.svg" alt="Sinop" width={120} height={34} className="mb-10" priority />
      <div className="w-full max-w-md rounded-2xl border border-line bg-paper p-7 text-ink">
        <h1 className="font-display text-[26px] font-semibold tracking-[-0.03em]">{hasPin ? "Owner only" : "Create your owner PIN"}</h1>
        <p className="mb-5 mt-2 text-[14px] text-muted">
          {hasPin
            ? "Staff can use this device, so your reports and settings need your PIN. Forgot it? Log in on a phone or computer that isn't a register and change it in Settings."
            : "Staff can use this device. This PIN keeps them out of your reports, settings and the owner register."}
        </p>
        {hasPin ? (
          <>
            <FingerprintUnlock next={next} />
            <UnlockForm next={next} />
          </>
        ) : (
          <OwnerPinForm next={next} />
        )}
      </div>
      <div className="mt-6 flex flex-col items-center gap-2">
        {device && (
          <Link href="/pos" className="inline-flex min-h-11 items-center px-4 text-[14px] font-semibold text-white/70 hover:text-white">
            Back to the register
          </Link>
        )}
        <form action={logout}>
          <SubmitButton variant="quiet" size="md" className={quiet}>
            Log out of the owner account
          </SubmitButton>
        </form>
      </div>
    </main>
  );
}
