import type { Metadata } from "next";
import SettingsClient from "@/components/admin/settings/SettingsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Store Settings | Crunch & Clove Admin",
};

export default function AdminSettingsPage() {
  return <SettingsClient />;
}
