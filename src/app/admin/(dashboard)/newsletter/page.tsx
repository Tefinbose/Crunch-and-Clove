import type { Metadata } from "next";
import NewsletterClient from "@/components/admin/newsletter/NewsletterClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Newsletter Subscribers | Crunch & Clove Admin",
};

export default function AdminNewsletterPage() {
  return <NewsletterClient />;
}
