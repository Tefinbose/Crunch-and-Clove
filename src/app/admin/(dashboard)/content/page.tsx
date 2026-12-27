import type { Metadata } from "next";
import ContentClient from "@/components/admin/content/ContentClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Website Content | Crunch & Clove Admin",
};

export default function AdminContentPage() {
  return <ContentClient />;
}
