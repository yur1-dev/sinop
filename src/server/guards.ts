import { redirect } from "next/navigation";
import { UserError } from "./validate";
import { getStaff, getUser, ownerLocked, type StaffContext, type UserContext } from "./session";

/** For pages and actions that need a signed-in owner/manager. */
export async function requireUser(): Promise<UserContext> {
  const u = await getUser();
  if (!u) redirect("/login");
  if (await ownerLocked(u)) redirect("/unlock");
  return u;
}

/** Owner-only actions (billing, staff, registers, business profile). */
export async function requireOwner(): Promise<UserContext> {
  const u = await requireUser();
  if (u.role !== "owner") throw new UserError("Only the owner can do this.");
  return u;
}

/** Changes are blocked while HQ has the business suspended (read-only). */
export async function requireActiveOwner(): Promise<UserContext> {
  const u = await requireOwner();
  if (u.business.status !== "active") throw new UserError("This account is suspended. Message Sinop support.");
  return u;
}

export async function requireHq(): Promise<UserContext> {
  const u = await requireUser();
  if (!u.isHq) redirect("/app");
  return u;
}

export async function requireStaff(): Promise<StaffContext> {
  const s = await getStaff();
  if (!s) redirect("/pos");
  return s;
}

/** Menu, prices and sold-out: owner or manager, and the account must be active. */
export async function requireActiveEditor(): Promise<UserContext> {
  const u = await requireUser();
  if (u.business.status !== "active") throw new UserError("This account is suspended. Message Sinop support.");
  return u;
}
