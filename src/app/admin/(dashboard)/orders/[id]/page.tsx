import type { Metadata } from "next";
import OrderDetailClient from "@/components/admin/orders/OrderDetailClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Order Details | Crunch & Clove Admin",
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailClient orderId={id} />;
}
