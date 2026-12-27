import type { Metadata } from "next";
import OrdersPageClient from "@/components/store/OrdersPageClient";

export const metadata: Metadata = {
  title: "My Orders | Crunch & Clove",
  description: "View your Crunch & Clove order history.",
};

export default function CustomerOrdersPage() {
  return <OrdersPageClient />;
}

