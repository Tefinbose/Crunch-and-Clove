import type { Metadata } from "next";
import BannersClient from "@/components/admin/banners/BannersClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Hero & Banners | Crunch & Clove Admin",
};

export default function AdminBannersPage() {
  return <BannersClient />;
}
