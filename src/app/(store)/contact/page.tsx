import type { Metadata } from "next";
import ContactForm from "@/components/store/ContactForm";

export const metadata: Metadata = {
  title: "Contact Us | Crunch & Clove",
  description:
    "Reach out to Crunch & Clove and Elite Bazaar for product inquiries, gifting, or wholesale partnerships.",
};

export default function ContactPage() {
  return (
    <>
      <section className="bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16 lg:py-20">
        <div className="mx-auto max-w-[1440px]">
          <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
            <span className="h-px w-8 bg-[#D4AF37]" />
            Get In Touch
          </p>
          <h1 className="mt-4 font-heading text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Contact <span className="text-[#D4AF37]">Us</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/60">
            Questions about our batches, custom festive hampers, or retail
            distribution? Write to us directly.
          </p>
        </div>
      </section>

      <section className="bg-[#F7F5EF] px-5 py-16 text-[#0B0B0B] sm:px-8 lg:px-16 lg:py-20">
        <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-4">
            <div className="border-b border-[#0B0B0B]/10 pb-6">
              <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                Brand House
              </p>
              <p className="mt-2 font-heading text-2xl font-semibold tracking-tight">Elite Bazaar</p>
              <p className="mt-1 text-sm text-gray-600">
                Crunch &amp; Clove Artisanal Cashews
              </p>
            </div>

            <div className="border-b border-[#0B0B0B]/10 pb-6">
              <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                Customer Care Hours
              </p>
              <p className="mt-2 text-sm text-gray-700">
                Monday – Saturday, 9:30 AM – 6:30 PM IST
              </p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                Gifting &amp; Bulk Orders
              </p>
              <p className="mt-2 text-sm leading-7 text-gray-600">
                Custom curated packs in 100 g, 200 g, and 500 g formats are
                available for celebrations and corporate hampers.
              </p>
            </div>
          </div>

          <div className="lg:col-span-8">
            <ContactForm />
          </div>
        </div>
      </section>
    </>
  );
}

