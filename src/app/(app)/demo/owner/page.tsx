import type { Metadata } from "next";
import { OwnerScreen } from "@/components/app/owner-screen";

export const metadata: Metadata = { title: "Owner (demo)" };

export default function Page() {
  return <OwnerScreen />;
}
