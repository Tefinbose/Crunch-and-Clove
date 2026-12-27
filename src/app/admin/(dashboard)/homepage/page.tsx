import type { Metadata } from "next";
import HomepageClient from "@/components/admin/homepage/HomepageClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Homepage Management | Crunch & Clove Admin",
};

export default function AdminHomepagePage() {
  return <HomepageClient />;
}
