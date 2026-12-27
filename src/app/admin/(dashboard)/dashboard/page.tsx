import type { Metadata } from "next";
import DashboardOverview from "@/components/admin/dashboard/DashboardOverview";

export const instant = false;

export const metadata: Metadata = {
  title: "Dashboard | Crunch & Clove Admin",
};

export default function AdminDashboardPage() {
  return <DashboardOverview />;
}

