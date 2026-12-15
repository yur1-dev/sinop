import { redirect } from "next/navigation";
import { googleConfigured } from "@/server/google";
import { getUser } from "@/server/session";
import { LoginForm } from "@/components/app/auth/login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getUser()) redirect("/app");
  const { error } = await searchParams;
  return <LoginForm googleEnabled={googleConfigured()} error={error} />;
}
