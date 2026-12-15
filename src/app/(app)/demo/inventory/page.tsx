import type { Metadata } from "next";
import { InventoryScreen } from "@/components/app/inventory-screen";

export const metadata: Metadata = { title: "Inventory (demo)" };

export default function Page() {
  return <InventoryScreen />;
}
