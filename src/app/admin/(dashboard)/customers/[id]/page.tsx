import type { Metadata } from "next";
import CustomerDetailClient from "@/components/admin/customers/CustomerDetailClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Customer Profile | Crunch & Clove Admin",
};

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CustomerDetailClient customerId={id} />;
}
