"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Leaf,
} from "lucide-react";
import type { StorefrontProductDTO } from "@/lib/services/storefront-catalog.service";

const goldText: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(100deg,#A87C1D 0%,#D4AF37 30%,#F7E39A 50%,#D4AF37 70%,#A87C1D 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

const pad = (n: number) => String(n).padStart(2, "0");

function splitGoldHeading(heading: string) {
  const words = heading.trim().split(/\s+/);
  if (words.length <= 1) {
    return { prefix: "", accent: heading.trim() };
  }
  return {
    prefix: words.slice(0, -1).join(" "),
    accent: words[words.length - 1],
  };
}

export default function FeaturedProductsClient({
  products,
  eyebrow = "Handpicked for you",
  heading = "Signature Selection",
}: {
  products: StorefrontProductDTO[];
  eyebrow?: string;
  heading?: string;
}) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const total = products.length;
  const { prefix: headingPrefix, accent: headingAccent } =
    splitGoldHeading(heading);

  useEffect(() => {
    if (!auto || total <= 1) return;
    const id = setInterval(() => setActive((i) => (i + 1) % total), 5500);
    return () => clearInterval(id);
  }, [auto, total]);

  if (total === 0) {
    return (
      <section className="relative isolate flex flex-col overflow-hidden bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent" />
        <div className="mx-auto w-full max-w-[1440px]">
          <header className="flex items-end justify-between gap-6">
            <div>
              <p className="mb-2 flex items-center gap-3 text-[10px] uppercase tracking-[4px] text-[#D4AF37]">
                <span className="h-px w-8 bg-[#D4AF37]" />
                {eyebrow}
              </p>
              <h2 className="font-heading text-3xl font-semibold leading-none tracking-tight sm:text-4xl lg:text-5xl">
                {headingPrefix ? `${headingPrefix} ` : ""}
                <span style={goldText}>{headingAccent}</span>
              </h2>
            </div>
            <Link
              href="/shop"
              className="group inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-medium text-white/90 transition duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-black"
            >
              Visit shop
              <ArrowRight size={14} />
            </Link>
          </header>

          <div className="mt-10 rounded-3xl border border-[#D4AF37]/20 bg-white/[0.03] px-6 py-14 text-center">
            <p className="font-heading text-2xl font-semibold text-white">
              Fresh Small-Batch Harvest Preparing
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-white/55">
              Our gourmet cashew varieties are being prepared and priced for the
              upcoming release. Check back soon or explore our collections.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const safeActive = active % total;
  const current = products[safeActive];
  const currentAccent = current.accentColor ?? "#D4AF37";
  const primaryVariant = current.variants[0];
  const badgeLabel = current.isBestSeller
    ? "Bestseller"
    : current.isNewArrival
      ? "New Arrival"
      : current.isFeatured
        ? "Signature"
        : current.category.name;

  const go = (index: number) => {
    setAuto(false);
    setActive((index + total) % total);
  };

  return (
    <section
      style={{ ["--accent" as string]: currentAccent }}
      className="relative isolate flex flex-col overflow-hidden bg-[#0B0B0B] px-5 py-10 text-white sm:px-8 lg:h-[calc(100svh-74px)] lg:min-h-[600px] lg:max-h-[860px] lg:px-16 lg:py-8"
    >
      {/* Ambient background */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25 blur-[140px] transition-colors duration-700"
        style={{ backgroundColor: currentAccent }}
      />
      <div className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/[0.14] blur-[150px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent" />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col">
        {/* Header */}
        <header className="flex items-end justify-between gap-6">
          <div>
            <p className="mb-2 flex items-center gap-3 text-[10px] uppercase tracking-[4px] text-[#D4AF37]">
              <span className="h-px w-8 bg-[#D4AF37]" />
              {eyebrow}
            </p>
            <h2 className="font-heading text-3xl font-semibold leading-none tracking-tight sm:text-4xl lg:text-5xl">
              {headingPrefix ? `${headingPrefix} ` : ""}
              <span style={goldText}>{headingAccent}</span>
            </h2>
          </div>

          <Link
            href="/shop"
            className="group hidden items-center gap-2 rounded-full border border-[#D4AF37]/40 px-5 py-2.5 text-xs font-medium text-white/90 transition duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-black sm:inline-flex"
          >
            View all products
            <ArrowRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </header>

        {/* Showcase */}
        <div className="mt-6 grid min-h-0 flex-1 grid-cols-1 items-center gap-6 lg:mt-4 lg:grid-cols-12 lg:gap-10">
          {/* Stage (image) */}
          <div className="relative order-1 flex items-center justify-center lg:order-2 lg:col-span-5">
            <div className="relative aspect-square w-[min(74vw,300px)] sm:w-[340px] lg:w-[min(34vw,50svh,420px)]">
              <div className="absolute inset-0 rounded-full border border-white/10" />
              <div
                className="absolute inset-[7%] rounded-full border transition-colors duration-700"
                style={{ borderColor: `${currentAccent}55` }}
              />
              <div
                className="absolute inset-[14%] rounded-full opacity-40 blur-2xl transition-colors duration-700"
                style={{ backgroundColor: currentAccent }}
              />
              <div className="absolute -bottom-3 left-1/2 h-5 w-3/5 -translate-x-1/2 rounded-full bg-black/75 blur-xl" />

              <div className="absolute inset-[12%] overflow-hidden rounded-full border border-white/15 bg-[#111] shadow-[0_28px_60px_rgba(0,0,0,0.75)]">
                {products.map((p, i) => (
                  <div
                    key={p.id}
                    aria-hidden={i !== safeActive}
                    className={`absolute inset-0 transition duration-700 ease-out ${
                      i === safeActive
                        ? "scale-100 opacity-100"
                        : "pointer-events-none scale-105 opacity-0"
                    }`}
                  >
                    <Image
                      src={p.primaryImage}
                      alt={p.name}
                      fill
                      priority={i === 0}
                      sizes="(min-width: 1024px) 380px, 300px"
                      className="object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_58%,rgba(11,11,11,0.55)_100%)]" />
                  </div>
                ))}
              </div>
            </div>

            <span className="absolute bottom-0 right-0 font-heading text-5xl font-semibold leading-none tracking-tight tabular-nums text-white/10 lg:text-7xl">
              {pad(safeActive + 1)}
              <span className="text-2xl text-white/15">/{pad(total)}</span>
            </span>
          </div>

          {/* Info */}
          <div className="order-2 lg:order-1 lg:col-span-4">
            <div key={current.id} className="animate-[fadeUp_0.6s_ease-out]">
              <span className="inline-flex items-center rounded-full bg-white/[0.06] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[2.5px] ring-1 ring-white/10">
                {badgeLabel}
              </span>

              <h3 className="mt-4 font-heading text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl lg:text-5xl">
                {current.name}
              </h3>
              <p className="mt-3 max-w-sm text-sm leading-7 text-white/60">
                {current.shortDescription ?? current.description}
              </p>

              <div className="mt-5 flex items-center gap-5 text-[10px] uppercase tracking-[2px] text-white/45">
                <span className="flex items-center gap-1.5">
                  {current.spiceLevel === 0 ? (
                    "Mild & natural"
                  ) : (
                    <>
                      {[1, 2, 3].map((i) => (
                        <Flame
                          key={i}
                          size={14}
                          className={
                            i <= current.spiceLevel
                              ? "text-[var(--accent)]"
                              : "text-white/15"
                          }
                          fill={i <= current.spiceLevel ? "currentColor" : "none"}
                        />
                      ))}
                    </>
                  )}
                </span>
                {primaryVariant && (
                  <>
                    <span className="h-3 w-px bg-white/15" />
                    <span>From {primaryVariant.weightLabel}</span>
                  </>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="font-body text-2xl font-semibold tabular-nums text-[#D4AF37]">
                    {current.startingPrice !== null ? (
                      `₹${current.startingPrice}`
                    ) : (
                      <span className="text-base font-normal text-white/50">
                        Check details
                      </span>
                    )}
                  </p>
                  <Link
                    href={`/shop/${current.slug}`}
                    className="group inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-black transition duration-300 hover:bg-[#F7E39A]"
                  >
                    {current.hasPurchasableVariant ? "Shop now" : "View details"}
                    <ArrowRight
                      size={14}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Link>
                </div>

                {total > 1 && (
                  <div className="flex items-center gap-2.5 lg:hidden">
                    <button
                      onClick={() => go(safeActive - 1)}
                      aria-label="Previous product"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={() => go(safeActive + 1)}
                      aria-label="Next product"
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {total > 1 && (
              <div className="mt-6 hidden items-center gap-3 lg:flex">
                <button
                  onClick={() => go(safeActive - 1)}
                  aria-label="Previous product"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => go(safeActive + 1)}
                  aria-label="Next product"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>

          {/* Selector */}
          <div className="order-3 lg:col-span-3">
            <ul className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-3">
              {products.slice(0, 4).map((p, i) => {
                const isActive = i === safeActive;
                const accent = p.accentColor ?? "#D4AF37";
                return (
                  <li key={p.id}>
                    <button
                      onClick={() => go(i)}
                      aria-pressed={isActive}
                      aria-label={p.name}
                      className={`group flex w-full flex-col items-center gap-2 rounded-2xl border p-2 text-left transition duration-300 lg:flex-row lg:gap-4 lg:p-3 ${
                        isActive
                          ? "border-[var(--accent)]/60 bg-white/[0.07]"
                          : "border-white/10 bg-white/[0.02] hover:border-white/25"
                      }`}
                    >
                      <span
                        className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl lg:h-16 lg:w-16"
                        style={{
                          background: `radial-gradient(circle at 50% 55%, ${accent}55, #111 75%)`,
                        }}
                      >
                        <Image
                          src={p.primaryImage}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </span>
                      <span
                        className={`block truncate text-[11px] font-medium lg:hidden ${
                          isActive ? "text-white" : "text-white/55"
                        }`}
                      >
                        {p.category.name}
                      </span>
                      <span className="hidden min-w-0 flex-1 lg:block">
                        <span className="block text-[10px] uppercase tracking-[2px] text-white/35">
                          {pad(i + 1)} / {p.category.name}
                        </span>
                        <span
                          className={`mt-0.5 block truncate text-sm transition-colors ${
                            isActive ? "text-white" : "text-white/60"
                          }`}
                        >
                          {p.name}
                        </span>
                      </span>
                      <ArrowRight
                        size={15}
                        className={`hidden shrink-0 transition lg:block ${
                          isActive
                            ? "text-[var(--accent)] opacity-100"
                            : "opacity-0 group-hover:opacity-50"
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>

            <Link
              href="/shop"
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#D4AF37]/35 px-5 py-2.5 text-xs font-medium text-white/90 transition hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-black sm:hidden"
            >
              View all products
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Footer note */}
        <p className="mt-6 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[4px] text-white/35 lg:mt-2">
          <Leaf size={12} className="text-[#2E7D32]" />
          Premium quality — Purely crafted
          <Leaf size={12} className="-scale-x-100 text-[#2E7D32]" />
        </p>
      </div>

      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </section>
  );
}

