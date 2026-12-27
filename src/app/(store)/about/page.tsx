import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getStorefrontContentPage } from "@/lib/services/content.service";

export const metadata: Metadata = {
  title: "Our Story | Crunch & Clove",
  description:
    "Discover the story behind Crunch & Clove, a gourmet cashew and snacking brand by Elite Bazaar.",
};

const FALLBACK_SECTIONS = [
  {
    heading: "Careful Grading",
    body: "Every batch begins with whole, uniformly graded kernels selected for natural sweetness, clean appearance, and satisfying bite.",
  },
  {
    heading: "Small-Batch Roasting",
    body: "Slow roasting ensures even golden warmth and preserves crunch without heavy oils or artificial fillers.",
  },
  {
    heading: "Honest Seasoning",
    body: "From fiery red chilli to freshly cracked black pepper, each spice blend is balanced to complement rather than mask the nut.",
  },
];

export default async function AboutPage() {
  const page = await getStorefrontContentPage("about");
  const eyebrow = page?.eyebrow || "Our Story — Elite Bazaar";
  const summary =
    page?.summary ||
    "Crunch & Clove was founded under Elite Bazaar with a simple conviction: everyday snacking deserves the same care, ingredient honesty, and presentation as fine pantry fare.";
  const sections =
    page && page.sections.length > 0 ? page.sections : FALLBACK_SECTIONS;

  return (
    <>
      <section className="bg-[#0B0B0B] px-5 py-14 text-white sm:px-8 lg:flex lg:min-h-[calc(100svh-74px)] lg:items-center lg:px-16 lg:py-10">
        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
              <span className="h-px w-8 bg-[#D4AF37]" />
              {eyebrow}
            </p>
            <h1 className="mt-5 font-heading text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              {page?.title || "Purely Crafted."}
              {!page?.title && (
                <span className="block text-[#D4AF37]">Naturally Crisp.</span>
              )}
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-8 text-white/65 sm:text-base">
              {summary}
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="relative mx-auto aspect-[4/5] max-w-[380px] overflow-hidden rounded-t-[999px] rounded-b-[28px] border border-[#D4AF37]/40 lg:max-h-[56svh]">
              <Image
                src="https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85"
                alt="Golden roasted cashews from Crunch & Clove"
                fill
                sizes="(min-width: 1024px) 440px, 90vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F7F5EF] px-5 py-20 text-[#0B0B0B] sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="max-w-xl">
            <p className="text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
              Our Craft
            </p>
            <h2 className="mt-3 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Behind Every Crunch &amp; Clove Pack
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {sections.map((section, idx) => (
              <div
                key={`${section.heading}-${idx}`}
                className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-8"
              >
                <span className="font-heading text-3xl font-semibold tracking-tight text-[#D4AF37]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-heading text-2xl font-semibold tracking-tight">
                  {section.heading}
                </h3>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-gray-600">
                  {section.body}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-3xl bg-[#0B0B0B] p-8 text-white sm:p-12">
            <div>
              <p className="text-[11px] uppercase tracking-[3.5px] text-[#D4AF37]">
                Ready to Taste
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight">
                Explore the Signature Collection
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-7 py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black"
            >
              Shop Collection
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
