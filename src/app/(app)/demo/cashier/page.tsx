import type { Metadata } from "next";
import { CashierScreen } from "@/components/app/pos/cashier-screen";

export const metadata: Metadata = { title: "Cashier (demo)" };

export default function Page() {
  return <CashierScreen />;
}
