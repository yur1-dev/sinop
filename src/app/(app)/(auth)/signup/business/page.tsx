import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GoogleBusinessForm } from "@/components/app/auth/google-business-form";
import { GSIGNUP_COOKIE } from "@/server/google";
import { getPendingGoogle } from "@/server/onboarding";
import { getUser } from "@/server/session";

export const metadata = { title: "Set up your business" };

export default async function GoogleBusinessPage() {
  if (await getUser()) redirect("/app");
  const pending = await getPendingGoogle((await cookies()).get(GSIGNUP_COOKIE)?.value);
  if (!pending) redirect("/signup");
  return <GoogleBusinessForm email={pending.email} name={pending.name} />;
}
