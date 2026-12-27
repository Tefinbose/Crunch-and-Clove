import type { Metadata } from "next";
import InquiriesClient from "@/components/admin/inquiries/InquiriesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Contact Inquiries | Crunch & Clove Admin",
};

export default function AdminInquiriesPage() {
  return <InquiriesClient />;
}
