import type { Metadata } from "next";
import InventoryClient from "@/components/admin/inventory/InventoryClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Inventory | Crunch & Clove Admin",
};

export default function AdminInventoryPage() {
  return <InventoryClient />;
}
