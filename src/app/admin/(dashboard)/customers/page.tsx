import type { Metadata } from "next";
import CustomersListClient from "@/components/admin/customers/CustomersListClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Customers | Crunch & Clove Admin",
};

export default function AdminCustomersPage() {
  return <CustomersListClient />;
}
