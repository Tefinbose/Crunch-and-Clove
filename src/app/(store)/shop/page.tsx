import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import ShopCatalog from "@/components/store/ShopCatalog";
import {
  getStorefrontCategories,
  getStorefrontProducts,
} from "@/lib/services/storefront-catalog.service";

export const metadata: Metadata = {
  title: "Shop Collection | Crunch & Clove",
  description:
    "Explore roasted, spiced, and plain gourmet cashews from Crunch & Clove.",
};

export default async function ShopPage() {
  const [categories, products] = await Promise.all([
    getStorefrontCategories(),
    getStorefrontProducts(),
  ]);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-[#D4AF37]/20 bg-[#0B0B0B] px-5 py-12 text-white sm:px-8 lg:px-16 lg:py-16">
        <Image
          src="https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1800&q=85"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover opacity-35"
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/85 to-[#0B0B0B]/40" />
        <div className="pointer-events-none absolute -right-24 top-0 -z-10 h-72 w-72 rounded-full bg-[#D4AF37]/15 blur-[120px]" />
        <div className="relative mx-auto max-w-[1440px]">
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
        <ShopCatalog categories={categories} products={products} />
      </Suspense>
    </>
  );
}
