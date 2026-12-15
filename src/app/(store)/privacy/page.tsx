import type { Metadata } from "next";
import PolicyPage from "@/components/store/PolicyPage";

export const metadata: Metadata = {
  title: "Privacy Policy | Crunch & Clove",
  description: "How Crunch & Clove and Elite Bazaar handle your personal information.",
};

export default function PrivacyPage() {
  return (
    <PolicyPage
      eyebrow="Legal & Privacy"
      title="Privacy Policy"
      summary="How we collect, protect, and use information shared with Crunch & Clove."
      sections={[
        {
          heading: "Information We Collect",
          body: "We collect only the details necessary to process inquiries and fulfill orders—such as your name, email address, phone number, and delivery address.",
        },
        {
          heading: "How Your Data Is Used",
          body: "Your contact and shipping details are used solely to communicate order updates, provide customer support, and arrange deliveries through our logistics partners.",
        },
        {
          heading: "Data Security & Storage",
          body: "We do not sell or rent customer information to third parties. Payment transactions are handled by encrypted payment partners rather than stored on our servers.",
        },
      ]}
    />
  );
}

