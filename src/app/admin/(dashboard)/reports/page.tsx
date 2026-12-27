import type { Metadata } from "next";
import ReportsClient from "@/components/admin/reports/ReportsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Reports & Analytics | Crunch & Clove Admin",
};

export default function AdminReportsPage() {
  return <ReportsClient />;
}
