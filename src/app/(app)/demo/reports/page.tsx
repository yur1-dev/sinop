import type { Metadata } from "next";
import { ReportsScreen } from "@/components/app/reports-screen";

export const metadata: Metadata = { title: "Reports (demo)" };

export default function Page() {
  return <ReportsScreen />;
}
