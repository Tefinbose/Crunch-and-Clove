import type { Metadata } from "next";
import OrdersListClient from "@/components/admin/orders/OrdersListClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Orders | Crunch & Clove Admin",
};

export default function AdminOrdersPage() {
  return <OrdersListClient />;
}
