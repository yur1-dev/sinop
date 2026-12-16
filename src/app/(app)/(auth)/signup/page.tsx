import { redirect } from "next/navigation";
import { googleConfigured } from "@/server/google";
import { getUser } from "@/server/session";
import { SignupForm } from "@/components/app/auth/signup-form";

export const metadata = { title: "Create your account" };

export default async function SignupPage() {
  if (await getUser()) redirect("/app");
  return <SignupForm googleEnabled={googleConfigured()} />;
}
