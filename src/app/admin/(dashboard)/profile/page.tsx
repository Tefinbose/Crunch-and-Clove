import type { Metadata } from "next";
import { requireAdminPage } from "@/lib/auth/session";
import AdminProfileClient from "@/components/admin/profile/AdminProfileClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Profile | Crunch & Clove Admin",
};

export default async function AdminProfilePage() {
  const admin = await requireAdminPage();
  return <AdminProfileClient initialAdmin={admin} />;
}

