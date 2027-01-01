import Link from "next/link";
import { ArrowUpRight, Leaf } from "lucide-react";
import CategoriesGridClient from "@/components/home/CategoriesGridClient";
import { getStorefrontCategories } from "@/lib/services/storefront-catalog.service";
import { getStorefrontHomepageConfig } from "@/lib/services/content.service";

function splitAccentHeading(heading: string) {
  const words = heading.trim().split(/\s+/);
  if (words.length <= 2) {
    return { prefix: "", accent: heading.trim() };
  }
  return {
    prefix: words.slice(0, -2).join(" "),
    accent: words.slice(-2).join(" "),
  };
}

export default async function Categories() {
  const [categories, config] = await Promise.all([
    getStorefrontCategories({ homepageOnly: true }),
    getStorefrontHomepageConfig(),
  ]);
  const { prefix, accent } = splitAccentHeading(config.categoriesHeading);

  return (
    <section className="relative isolate flex flex-col justify-center overflow-hidden bg-[#F7F5EF] px-5 py-14 sm:px-8 lg:min-h-[600px] lg:px-16 lg:py-14">
      {/* Soft decorative background */}
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#D4AF37]/15 blur-[140px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/10 blur-[140px]" />

      <div className="mx-auto w-full max-w-[1440px]">
        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 lg:mb-9">
          <div>
            <p className="mb-3 flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
              <Leaf size={14} />
              {config.categoriesEyebrow}
            </p>
            <h2 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-[#0B0B0B] sm:text-5xl">
              {prefix ? `${prefix} ` : ""}
              <span className="relative inline-block text-[#A87C1D]">
                {accent}
                <span className="absolute -bottom-1 left-0 h-[3px] w-full rounded-full bg-gradient-to-r from-[#D4AF37] to-transparent" />
              </span>
            </h2>
          </div>

          <div className="max-w-sm">
            <p className="text-sm leading-7 text-gray-500">
              {config.categoriesDescription}
            </p>
            <Link
              href="/shop"
              className="group mt-4 inline-flex items-center gap-2 border-b border-[#0B0B0B]/30 pb-1 text-xs font-semibold uppercase tracking-[2px] text-[#0B0B0B] transition hover:border-[#D4AF37] hover:text-[#A87C1D]"
            >
              Shop everything
              <ArrowUpRight
                size={15}
                className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </div>

        {/* Always single-row category showcase */}
        <CategoriesGridClient categories={categories} />
      </div>
    </section>
  );
}
