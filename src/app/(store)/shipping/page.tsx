import type { Metadata } from "next";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata: Metadata = {
  title: "Shipping Policy | Crunch & Clove",
  description: "Dispatch, packaging, and delivery timelines for Crunch & Clove orders.",
};

export default function ShippingPage() {
  return (
    <PolicyPage
      eyebrow="Customer Care"
      title="Shipping Policy"
      summary="How we pack, dispatch, and deliver your roasted cashews across India."
      sections={[
        {
          heading: "Dispatch Timelines",
          body: "Orders are freshly packed and dispatched within 1 to 2 business days from confirmation. Orders placed on Sundays or public holidays ship on the next working day.",
        },
        {
          heading: "Delivery Estimates",
          body: "Standard delivery typically arrives within 3 to 6 business days depending on your pin code and local courier serviceability.",
        },
        {
          heading: "Protective Packaging",
          body: "Every Crunch & Clove pouch is sealed to lock in crispness and cushioned inside outer shipping cartons to prevent crushing during transit.",
        },
      ]}
    />
  );
}

