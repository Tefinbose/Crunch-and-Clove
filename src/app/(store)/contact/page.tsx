import type { Metadata } from "next";
import Image from "next/image";
import ContactForm from "@/components/store/ContactForm";
import { getStorefrontSiteSettings } from "@/lib/services/content.service";

export const metadata: Metadata = {
  title: "Contact Us | Crunch & Clove",
  description:
    "Reach out to Crunch & Clove and Elite Bazaar for product inquiries, gifting, or wholesale partnerships.",
};

export default async function ContactPage() {
  const site = await getStorefrontSiteSettings();

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-[#D4AF37]/20 bg-[#0B0B0B] px-5 py-14 text-white sm:px-8 lg:px-16 lg:py-20">
        <Image
          src="https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1800&q=85"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/85 to-[#0B0B0B]/45" />
        <div className="pointer-events-none absolute -right-24 top-0 -z-10 h-72 w-72 rounded-full bg-[#D4AF37]/15 blur-[120px]" />
        <div className="relative mx-auto max-w-[1440px]">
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
              <p className="mt-2 font-heading text-2xl font-semibold tracking-tight">
                {site.brandHouse}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                {site.storeName} Artisanal Cashews
              </p>
            </div>

            {(site.supportEmail || site.supportPhone || site.businessAddress) && (
              <div className="border-b border-[#0B0B0B]/10 pb-6 space-y-2">
                <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                  Direct Contact
                </p>
                {site.supportEmail && (
                  <p className="text-sm text-gray-700">
                    <span className="font-medium text-[#0B0B0B]">Email:</span>{" "}
                    {site.supportEmail}
                  </p>
                )}
                {site.supportPhone && (
                  <p className="text-sm text-gray-700">
                    <span className="font-medium text-[#0B0B0B]">Phone:</span>{" "}
                    {site.supportPhone}
                  </p>
                )}
                {site.businessAddress && (
                  <p className="whitespace-pre-line text-sm text-gray-700">
                    {site.businessAddress}
                  </p>
                )}
              </div>
            )}

            <div className="border-b border-[#0B0B0B]/10 pb-6">
              <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                Customer Care Hours
              </p>
              <p className="mt-2 text-sm text-gray-700">{site.contactHours}</p>
            </div>

            <div>
              <p className="text-[10px] uppercase tracking-[3px] text-[#2E7D32]">
                Gifting &amp; Bulk Orders
              </p>
              <p className="mt-2 text-sm leading-7 text-gray-600">
                {site.contactGiftingNote}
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
