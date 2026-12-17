import Image from "next/image";
import Link from "next/link";
import { LayoutDashboard, Lock, MonitorSmartphone } from "lucide-react";
import { db, oid, type ShiftDoc } from "@/server/models";
import { getMenu } from "@/server/menu";
import { getOpenShift, mayUseShift, peekNextSeq } from "@/server/register";
import { getDevice, getStaff, getUser } from "@/server/session";
import { isObjectId } from "@/server/validate";
import { lockRegister } from "@/server/actions/pos";
import { buttonClass } from "@/components/app/ui/button";
import { SubmitButton } from "@/components/app/ui/form";
import { PinLock } from "@/components/app/pos/pin-lock";
import { LockOffice } from "@/components/app/pos/lock-office";
import { RegisterBar } from "@/components/app/pos/register-bar";
import { limitsFor } from "@/server/plans";
import { planState, type PlanFields } from "@/server/plan-state";
import { allowedRegisterIds, allowedStaff } from "@/server/plan-access";
import { RegisterScreen } from "@/components/app/pos/register-screen";
import { OpenShiftForm } from "@/components/app/pos/shift-forms";
import { ShiftReport } from "@/components/app/pos/shift-report";

export const metadata = { title: "Register" };
export const dynamic = "force-dynamic";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-night px-4 py-5 text-white">
      <LockOffice />
      <Image src="/brand/lockup-dark.svg" alt="Sinop" width={120} height={34} className="mb-6" priority />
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

  const { Business: Shops } = await db();
  const shopPlan = planState((await Shops.findById(device.businessId).lean<PlanFields>()) ?? {}).plan;
  if (!(await allowedRegisterIds(device.businessId, shopPlan)).has(device.registerId)) {
    return (
      <Frame>
        <div className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-night-2 p-7 text-center">
          <Lock className="mx-auto size-10 text-mint" aria-hidden />
          <h1 className="mt-4 font-display text-[24px] font-semibold tracking-[-0.02em]">This register is paused</h1>
          <p className="mt-2 text-[15px] text-white/65">Your plan covers {limitsFor(shopPlan).registers === 1 ? "one register" : `${limitsFor(shopPlan).registers} registers`}. Upgrade to use this one again.</p>
          <Link href="/unlock?next=/app/billing" className={buttonClass("primary", "lg", "mt-6 w-full")}>
            See plans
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
      const lock = (label: string) => (
        <form action={lockRegister}>
          <SubmitButton variant="quiet" size="md" className="text-white/70 hover:bg-white/[0.06] hover:text-white">
            <Lock className="size-4" aria-hidden /> {label}
          </SubmitButton>
        </form>
      );
      // One thing per screen: the summary first, then (only if asked) the next shift.
      if (last) {
        return (
          <Frame>
            <div className="flex w-full flex-col items-center gap-4">
              <ShiftReport shift={last} />
              <Link href="/pos" className={buttonClass("primary", "lg", "w-full max-w-md")}>
                Start a new shift
              </Link>
              {lock("Done, lock register")}
            </div>
          </Frame>
        );
      }
      return (
        <Frame>
          <div className="flex w-full flex-col items-center gap-6">
            <div className="w-full max-w-md rounded-2xl border border-line bg-paper p-7 text-ink">
              <p className="font-mono text-[12px] uppercase tracking-[0.08em] text-pandan-700">{device.registerName}</p>
              <h1 className="mt-1 font-display text-[26px] font-semibold tracking-[-0.03em]">Hi, {staff.name.split(" ")[0]}. Open your shift.</h1>
              <p className="mb-5 mt-2 text-[14px] text-muted">Count the cash in the drawer before the first sale.</p>
              <OpenShiftForm />
            </div>
            {lock("Lock register")}
            {staff.role === "owner" && (
              <Link href="/app" className="inline-flex min-h-11 items-center gap-2 px-4 text-[14px] font-semibold text-white/70 hover:text-white">
                <LayoutDashboard className="size-4" aria-hidden /> Back office
              </Link>
            )}
          </div>
        </Frame>
      );
    }

    const { Business, Branch } = await db();
    if (!mayUseShift(staff, shift)) {
      return (
        <Frame>
          <div className="w-full max-w-md rounded-2xl border border-line bg-paper p-7 text-center text-ink">
            <h1 className="font-display text-[24px] font-semibold tracking-[-0.02em]">{shift.openedBy.name}&apos;s shift is still open</h1>
            <p className="mt-2 text-[14px] text-muted">
              Each drawer belongs to one cashier. Ask {shift.openedBy.name} to close it, or have a manager or the owner unlock the register.
            </p>
            <form action={lockRegister} className="mt-5">
              <SubmitButton variant="primary" size="lg" className="w-full">Lock register</SubmitButton>
            </form>
          </div>
        </Frame>
      );
    }

    const [menu, nextSeq, business, branch] = await Promise.all([
      getMenu(device.businessId),
      peekNextSeq(device.businessId),
      Business.findById(device.businessId).lean<{ name: string; plan?: string; paidUntil?: Date; trialEndsAt?: Date; profile?: { registeredName?: string; tin?: string; address?: string; phone?: string; vatRegistered?: boolean } }>(),
      Branch.findOne({ businessId: oid(device.businessId), _id: oid(device.branchId) }).lean<{ name: string }>(),
    ]);
    return (
      <>
      <LockOffice />
      <RegisterScreen
        menu={menu}
        nextSeq={nextSeq}
        canPromo={staff.role !== "cashier"}
        canVoucher={limitsFor(planState(business ?? {}).plan).inventory}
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
            isOwner={staff.role === "owner"}
          />
        }
      />
      </>
    );
  }

  const { User } = await db();
  const [{ all, allowed }, owner] = await Promise.all([
    allowedStaff(device.businessId, shopPlan),
    User.findOne({ businessId: oid(device.businessId), role: "owner", pinHash: { $exists: true } }).lean<{ name: string }>(),
  ]);
  const ownerHere = !!user && user.businessId === device.businessId && user.role === "owner";
  const max = limitsFor(shopPlan).staff;
  const people = [...allowed].sort((a, b) => a.name.localeCompare(b.name)).map((s) => ({ id: String(s._id), name: s.name }));
  if (owner) people.push({ id: "owner", name: `${owner.name.split(" ")[0]} (owner)` });
  const ownerNeedsPin = !owner && ownerHere;

  return (
    <Frame>
      <PinLock registerName={device.registerName} staff={people} />
      {ownerNeedsPin && (
        <Link href="/unlock?next=/pos" className="mt-6 inline-flex min-h-11 items-center px-4 text-[14px] font-semibold text-white/70 hover:text-white">
          Owner? Create your PIN
        </Link>
      )}
      {ownerHere && (
        <Link href="/unlock?next=/app" className="mt-1 inline-flex min-h-11 items-center gap-2 px-4 text-[13px] font-semibold text-white/55 hover:text-white">
          <LayoutDashboard className="size-4" aria-hidden /> Owner: back office
        </Link>
      )}
      {ownerHere && (
        <Link href="/unlock?next=/app/staff" className="inline-flex min-h-11 items-center px-4 text-center text-[13px] text-white/45 hover:text-white">
          {all} of {max === Infinity ? "unlimited" : max} staff · Manage
        </Link>
      )}
    </Frame>
  );
}
