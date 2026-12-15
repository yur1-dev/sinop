import { redirect } from "next/navigation";
import { getUser } from "@/server/session";
import { LoginForm } from "@/components/app/auth/login-form";

export const metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getUser()) redirect("/app");
  return <LoginForm />;
}
