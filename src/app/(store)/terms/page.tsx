import type { Metadata } from "next";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata: Metadata = {
  title: "Terms & Conditions | Crunch & Clove",
  description: "Terms governing use of the Crunch & Clove storefront.",
};

export default function TermsPage() {
  return (
    <PolicyPage
      eyebrow="Legal & Terms"
      title="Terms & Conditions"
      summary="Guidelines for browsing, ordering, and engaging with Crunch & Clove by Elite Bazaar."
      sections={[
        {
          heading: "Product Information",
          body: "We strive to represent weights, ingredients, and packaging accurately. Natural variations in cashew kernel colour and size occur across harvests.",
        },
        {
          heading: "Orders & Pricing",
          body: "All orders are subject to batch availability. Applicable taxes and shipping fees are shown clearly prior to final payment confirmation.",
        },
        {
          heading: "Intellectual Property",
          body: "The Crunch & Clove name, crest, and storefront content belong to Elite Bazaar and may not be reproduced without written permission.",
        },
      ]}
    />
  );
}

