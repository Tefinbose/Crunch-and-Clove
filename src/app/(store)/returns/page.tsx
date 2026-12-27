import type { Metadata } from "next";
import PolicyPage from "@/components/store/PolicyPage";
import { getStorefrontContentPage } from "@/lib/services/content.service";

export const metadata: Metadata = {
  title: "Returns & Refunds | Crunch & Clove",
  description: "Replacement and refund guidelines for Crunch & Clove orders.",
};

const FALLBACK = {
  eyebrow: "Customer Care",
  title: "Returns & Refunds",
  summary:
    "Our commitment to freshness and swift resolution if an order arrives damaged.",
  sections: [
    {
      heading: "Eligibility for Replacement or Refund",
      body: "Because our products are perishable food items, opened pouches cannot be returned. However, if your order arrives damaged, tampered with, or incorrect, we will replace it or issue a full refund.",
    },
    {
      heading: "Reporting Window",
      body: "Please share your order number and clear photographs of the outer box and inner pouches within 48 hours of delivery via our contact page.",
    },
    {
      heading: "Refund Processing",
      body: "Approved refunds are returned to the original payment method within 5 to 7 business days after verification.",
    },
  ],
};

export default async function ReturnsPage() {
  const page = await getStorefrontContentPage("returns");

  return (
    <PolicyPage
      eyebrow={page?.eyebrow || FALLBACK.eyebrow}
      title={page?.title || FALLBACK.title}
      summary={page?.summary || FALLBACK.summary}
      sections={
        page && page.sections.length > 0 ? page.sections : FALLBACK.sections
      }
    />
  );
}
