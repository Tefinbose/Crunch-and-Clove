"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { StorefrontCategoryDTO } from "@/lib/services/storefront-catalog.service";

const FALLBACK_CATEGORY_IMAGE =
  "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85";

export default function CategoriesGridClient({
  categories,
}: {
  categories: StorefrontCategoryDTO[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const useSingleRowScroll = categories.length > 4;

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  if (categories.length === 0) {
    return (
      <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-14 text-center">
        <p className="font-heading text-2xl font-semibold text-[#0B0B0B]">
          Collections are being curated
        </p>
        <p className="mt-2 text-sm text-gray-500">
          Visit our shop to explore newly added cashew varieties.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      {useSingleRowScroll && (
        <div className="mb-3 hidden items-center justify-end gap-2 lg:flex">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label="Scroll collections left"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0B0B0B]/15 bg-white text-[#0B0B0B] transition hover:border-[#D4AF37] hover:text-[#A87C1D]"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label="Scroll collections right"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#0B0B0B]/15 bg-white text-[#0B0B0B] transition hover:border-[#D4AF37] hover:text-[#A87C1D]"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <div
        ref={trackRef}
        className={`-mx-5 flex flex-nowrap snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-8 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:gap-5 sm:px-0 ${
          useSingleRowScroll
            ? "lg:gap-6"
            : "lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:pb-6 lg:pt-0"
        }`}
      >
        {categories.map((category, index) => {
          const accent = category.accentColor ?? "#C99A1B";
          const indexLabel = String(index + 1).padStart(2, "0");
          return (
            <Link
              href={`/shop?category=${encodeURIComponent(category.slug)}`}
              key={category.id}
              style={{ ["--accent" as string]: accent }}
              className={`group relative block h-[370px] w-[78vw] max-w-[300px] shrink-0 snap-center overflow-hidden rounded-[26px] bg-[#E9E5DA] shadow-[0_20px_50px_-30px_rgba(0,0,0,0.5)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_40px_70px_-30px_var(--accent)] sm:h-[380px] sm:w-[46vw] sm:max-w-[320px] lg:h-[min(48svh,440px)] ${
                useSingleRowScroll
                  ? "lg:w-[calc((100%-72px)/4)] lg:max-w-none lg:snap-start"
                  : "lg:w-auto lg:max-w-none"
              } ${
                index % 2 === 1 ? "lg:translate-y-5 lg:hover:translate-y-3" : ""
              }`}
            >
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 50% 30%, ${accent}66, #1a1a1a 75%)`,
                }}
              />
              <Image
                src={category.image ?? FALLBACK_CATEGORY_IMAGE}
                alt={category.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 46vw, 78vw"
                className="object-cover transition duration-[900ms] ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />

              <span
                className="absolute right-5 top-3 font-heading text-7xl font-semibold leading-none tracking-tight text-transparent transition duration-500 group-hover:-translate-y-1"
                style={{ WebkitTextStroke: "1px rgba(255,255,255,0.45)" }}
              >
                {indexLabel}
              </span>

              <span className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition duration-500 group-hover:bg-[#D4AF37] group-hover:text-black">
                <ArrowUpRight
                  size={19}
                  className="transition duration-500 group-hover:rotate-12"
                />
              </span>

              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/15 bg-black/35 p-5 text-white backdrop-blur-md transition duration-500 group-hover:bg-black/55">
                <p className="mb-2 text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                  Collection {indexLabel}
                </p>
                <h3 className="font-heading text-2xl font-semibold leading-tight tracking-tight">
                  {category.name}
                </h3>
                <p className="mt-1.5 text-xs leading-5 text-white/70">
                  {category.description ?? "Small-batch roasted cashews."}
                </p>
                <div className="grid grid-rows-[1fr] transition-all duration-500 lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr]">
                  <div className="overflow-hidden">
                    <span className="mt-3.5 inline-flex items-center gap-2 border-t border-white/25 pt-3 text-[11px] font-semibold uppercase tracking-[2px] text-[#D4AF37] lg:mt-4">
                      Explore collection
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
