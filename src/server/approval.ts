import bcrypt from "bcryptjs";
import { db, oid } from "./models";
import { clear, fail, isLocked } from "./rate-limit";
import type { StaffContext } from "./session";
import { pin as vPin, UserError } from "./validate";

/** A cashier needs a manager or the owner to type their PIN. Returns the name of whoever approved. */
export async function approvedBy(staff: StaffContext, approverPin: string): Promise<string> {
  if (staff.role !== "cashier") return staff.name;
  const key = `voidpin:${staff.registerId}`;
  if (await isLocked(key, 5)) throw new UserError("Too many wrong PINs. Wait 5 minutes.");
  const p = vPin(approverPin);
  const bid = oid(staff.businessId);
  const { Staff, User } = await db();
  type Person = { name: string; pinHash?: string };
  const [managers, owner] = await Promise.all([
    Staff.find({ businessId: bid, role: "manager", active: true }).select("+pinHash").lean<Person[]>(),
    User.findOne({ businessId: bid, role: "owner" }).select("+pinHash").lean<Person>(),
  ]);
  for (const person of [...managers, ...(owner ? [owner] : [])]) {
    if (p && person.pinHash && (await bcrypt.compare(p, person.pinHash))) {
      await clear(key);
      return person.name;
    }
  }
  await fail(key, 5 * 60_000);
  throw new UserError("That isn't a manager or owner PIN.");
}
