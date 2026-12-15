import Image from "next/image";
import Link from "next/link";
import { Lock, MonitorSmartphone } from "lucide-react";
import { db, oid, type ShiftDoc } from "@/server/models";
import { getMenu } from "@/server/menu";
import { getOpenShift, peekNextSeq } from "@/server/register";
import { getDevice, getStaff, getUser } from "@/server/session";
import { isObjectId } from "@/server/validate";
import { lockRegister, ownerOpenRegister } from "@/server/actions/pos";
import { buttonClass } from "@/components/app/ui/button";
import { SubmitButton } from "@/components/app/ui/form";
import { PinLock } from "@/components/app/pos/pin-lock";
import { RegisterBar } from "@/components/app/pos/register-bar";
import { limitsFor } from "@/server/plans";
import { RegisterScreen } from "@/components/app/pos/register-screen";
import { OpenShiftForm } from "@/components/app/pos/shift-forms";
import { ShiftReport } from "@/components/app/pos/shift-report";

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

export default async function PosPage({ searchParams }: { searchParams: Promise<{ closed?: string }> }) {
  const [device, user, { closed }] = await Promise.all([getDevice(), getUser(), searchParams]);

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
    const shift = await getOpenShift(device.businessId, device.registerId);

    if (!shift) {
      // Nothing is open: show last shift's summary (if we just closed one), then ask for the starting cash.
      let last: ShiftDoc | null = null;
      if (closed && isObjectId(closed)) {
        const { Shift } = await db();
        last = await Shift.findOne({ businessId: oid(device.businessId), registerId: oid(device.registerId), _id: oid(closed), status: "closed" }).lean<ShiftDoc>();
      }
      return (
        <Frame>
          <div className="flex w-full flex-col items-center gap-6">
            {last && <ShiftReport shift={last} />}
            <div className="w-full max-w-md rounded-2xl border border-line bg-white p-7 text-ink">
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-pandan-700">{device.registerName}</p>
              <h1 className="mt-1 font-display text-[26px] font-semibold tracking-[-0.03em]">Hi, {staff.name.split(" ")[0]}. Open your shift.</h1>
              <p className="mb-5 mt-2 text-[14px] text-muted">Count the cash in the drawer before the first sale.</p>
              <OpenShiftForm />
            </div>
            <form action={lockRegister}>
              <SubmitButton variant="quiet" size="md" className="text-white/70 hover:bg-white/[0.06] hover:text-white">
                <Lock className="size-4" aria-hidden /> Lock register
              </SubmitButton>
            </form>
          </div>
        </Frame>
      );
    }

    const { Business, Branch } = await db();
    const [menu, nextSeq, business, branch] = await Promise.all([
      getMenu(device.businessId),
      peekNextSeq(device.businessId),
      Business.findById(device.businessId).lean<{ name: string; plan?: string; profile?: { registeredName?: string; tin?: string; address?: string; phone?: string; vatRegistered?: boolean } }>(),
      Branch.findOne({ businessId: oid(device.businessId), _id: oid(device.branchId) }).lean<{ name: string }>(),
    ]);
    return (
      <RegisterScreen
        menu={menu}
        nextSeq={nextSeq}
        canPromo={staff.role !== "cashier"}
        canVoucher={limitsFor(business?.plan ?? "starter").inventory}
        header={{
          business: {
            name: business?.profile?.registeredName || business?.name || "",
            tin: business?.profile?.tin ?? "",
            address: business?.profile?.address ?? "",
            phone: business?.profile?.phone ?? "",
            vatRegistered: !!business?.profile?.vatRegistered,
          },
          branch: branch?.name ?? "",
          register: device.registerName,
          registerId: device.registerId,
          cashier: staff.name,
        }}
        bar={
          <RegisterBar
            business={business?.name ?? "Register"}
            registerName={device.registerName}
            staffName={staff.name}
            shiftSince={shift.openedAt.toISOString()}
            registerId={device.registerId}
          />
        }
      />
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
