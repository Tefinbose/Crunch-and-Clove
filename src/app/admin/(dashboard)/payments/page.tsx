import type { Metadata } from "next";
import PaymentsClient from "@/components/admin/payments/PaymentsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Payments | Crunch & Clove Admin",
};

export default function AdminPaymentsPage() {
  return <PaymentsClient />;
}
