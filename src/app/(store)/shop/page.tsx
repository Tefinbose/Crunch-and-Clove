import type { Metadata } from "next";
import { Suspense } from "react";
import ShopCatalog from "@/components/store/ShopCatalog";

export const metadata: Metadata = {
  title: "Shop Collection | Crunch & Clove",
  description:
    "Explore roasted, spiced, and plain gourmet cashews from Crunch & Clove.",
};

export default function ShopPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[#0B0B0B] px-5 py-10 text-white sm:px-8 lg:px-16 lg:py-12">
        <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-[120px]" />
        <div className="mx-auto max-w-[1440px]">
          <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
            <span className="h-px w-8 bg-[#D4AF37]" />
            Signature Collection
          </p>
          <h1 className="mt-4 font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Curated <span className="text-[#D4AF37]">Cashews</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-white/60">
            Small-batch roasted and carefully graded whole cashews crafted for
            clean flavour and an unmistakable crunch.
          </p>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="bg-[#F7F5EF] px-5 py-20 text-center text-sm text-gray-500">
            Loading collection...
          </div>
        }
      >
        <ShopCatalog />
      </Suspense>
    </>
  );
}

