import type { Metadata } from "next";
import AdminActivityClient from "@/components/admin/activity/AdminActivityClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Activity Log | Crunch & Clove Admin",
};

export default function AdminActivityPage() {
  return <AdminActivityClient />;
}

