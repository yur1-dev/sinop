import Image from "next/image";
import Link from "next/link";
import { Lock, MonitorSmartphone } from "lucide-react";
import { db, oid } from "@/server/models";
import { getDevice, getStaff, getUser } from "@/server/session";
import { lockRegister, ownerOpenRegister } from "@/server/actions/pos";
import { buttonClass } from "@/components/app/ui/button";
import { SubmitButton } from "@/components/app/ui/form";
import { PinLock } from "@/components/app/pos/pin-lock";

export const metadata = { title: "Register" };
export const dynamic = "force-dynamic";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-night px-4 py-10 text-white">
      <Image src="/brand/lockup-dark.svg" alt="Sinop" width={120} height={34} className="mb-10" priority />
      {children}
    </main>
  );
}

export default async function PosPage() {
  const [device, user] = await Promise.all([getDevice(), getUser()]);

  if (!device) {
    return (
      <Frame>
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-night-2 p-7 text-center">
          <MonitorSmartphone className="mx-auto size-10 text-mint" aria-hidden />
          <h1 className="mt-4 font-display text-[24px] font-semibold tracking-[-0.02em]">This device isn&apos;t a register yet</h1>
          <p className="mt-2 text-[15px] text-white/65">
            The owner logs in on this tablet, opens Registers, and taps &ldquo;Use this device&rdquo;.
          </p>
          <Link href={user ? "/app/registers" : "/login"} className={buttonClass("primary", "lg", "mt-6 w-full")}>
            {user ? "Go to Registers" : "Owner login"}
          </Link>
        </div>
      </Frame>
    );
  }

  const staff = await getStaff();
  if (staff) {
    return (
      <Frame>
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-night-2 p-7 text-center">
          <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-mint">{device.registerName} · open</p>
          <h1 className="mt-3 font-display text-[28px] font-semibold tracking-[-0.03em]">Hi, {staff.name.split(" ")[0]}</h1>
          <p className="mt-2 text-[15px] text-white/65">
            The selling screen arrives with the menu in the next update. Your PIN login and this register are ready.
          </p>
          <form action={lockRegister} className="mt-6">
            <SubmitButton variant="ghost" className="w-full">
              <Lock className="size-4" aria-hidden /> Lock register
            </SubmitButton>
          </form>
        </div>
      </Frame>
    );
  }

  const { Staff } = await db();
  const team = await Staff.find({ businessId: oid(device.businessId), active: true })
    .sort({ name: 1 })
    .lean<{ _id: unknown; name: string }[]>();
  const ownerHere = !!user && user.businessId === device.businessId && user.role === "owner";

  return (
    <Frame>
      <PinLock registerName={device.registerName} staff={team.map((s) => ({ id: String(s._id), name: s.name }))} />
      {ownerHere && (
        <form action={ownerOpenRegister} className="mt-6">
          <SubmitButton variant="quiet" size="md" className="text-white/70 hover:bg-white/[0.06] hover:text-white">
            Open as {user!.name.split(" ")[0]} (owner)
          </SubmitButton>
        </form>
      )}
    </Frame>
  );
}
