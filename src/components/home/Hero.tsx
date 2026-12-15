"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  ChevronLeft,
  ChevronRight,
  Leaf,
  ShieldCheck,
  Star,
} from "lucide-react";

type HeroSlide = {
  eyebrow: string;
  titleTop: string;
  titleAccent: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
  badgeTitle: string;
  badgeSub: string;
  tag: string;
};

const slides: HeroSlide[] = [
  {
    eyebrow: "Curated by Elite Bazaar",
    titleTop: "A Taste of",
    titleAccent: "Pure Indulgence.",
    description:
      "Discover the art of exceptional snacking. Premium cashews, slow roasted and thoughtfully crafted for moments worth savouring.",
    ctaLabel: "Explore Collection",
    ctaHref: "/shop",
    image:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Golden roasted cashews from Crunch & Clove",
    badgeTitle: "Small-Batch Cashews",
    badgeSub: "200 g — Resealable",
    tag: "4 Flavours",
  },
  {
    eyebrow: "Signature Bestseller",
    titleTop: "Boldly Spiced.",
    titleAccent: "Crisp Heat.",
    description:
      "Whole W240 cashews dry-roasted in small batches and finished with vibrant crushed red chilli and warm aromatic spices.",
    ctaLabel: "Shop Chilli",
    ctaHref: "/shop?category=chilli",
    image:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Chilli dry roasted cashew spices",
    badgeTitle: "Chilli Dry Roasted",
    badgeSub: "Heat Level 3/3",
    tag: "Bestseller",
  },
  {
    eyebrow: "Aromatic Craft",
    titleTop: "Cracked Pepper.",
    titleAccent: "Refined Bite.",
    description:
      "Hand-selected whole cashews lightly toasted and coated in freshly cracked black pepper and fine sea salt.",
    ctaLabel: "Shop Pepper",
    ctaHref: "/shop?category=pepper",
    image:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Black pepper and warm spices for Pepper Cashews",
    badgeTitle: "Pepper Cashews",
    badgeSub: "Heat Level 2/3",
    tag: "Popular",
  },
  {
    eyebrow: "Pure & Wholesome",
    titleTop: "Naturally Sweet.",
    titleAccent: "Clean Crunch.",
    description:
      "Grade-A whole cashews gently dried to preserve their creamy natural sweetness and crisp golden snap.",
    ctaLabel: "Shop Plain",
    ctaHref: "/shop?category=plain",
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Whole natural plain cashews",
    badgeTitle: "Plain Cashews",
    badgeSub: "100% Whole Kernels",
    tag: "Classic",
  },
];

const flavours = [
  { name: "Chilli Dry Roasted" },
  { name: "Pepper" },
  { name: "Plain" },
  { name: "Toasted" },
];

const trust = [
  { icon: Award, title: "Premium", label: "Hand-selected" },
  { icon: Leaf, title: "Natural", label: "Pure goodness" },
  { icon: ShieldCheck, title: "Perfect", label: "Crisp roast" },
];

export default function Hero() {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const touchStartX = useRef<number | null>(null);
  const total = slides.length;
  const current = slides[active];

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % total);
    }, 5500);
    return () => clearInterval(id);
  }, [auto, total]);

  const go = (index: number) => {
    setAuto(false);
    setActive((index + total) % total);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      go(delta < 0 ? active + 1 : active - 1);
    }
  };

  return (
    <section
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative isolate overflow-hidden bg-[#0B0B0B] text-white"
    >
      {/* Scoped animations */}
      <style>{`
        @keyframes ch-fade-up { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes ch-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes ch-marquee { to { transform: translateX(-50%); } }
        @keyframes ch-shine { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        .ch-slide-in { animation: ch-fade-up .55s cubic-bezier(.22,1,.36,1) forwards; }
        .ch-gold-text {
          background-image: linear-gradient(100deg, #A87C1D 0%, #D4AF37 25%, #F7E39A 50%, #D4AF37 75%, #A87C1D 100%);
          background-size: 200% auto;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: ch-shine 6s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .ch-slide-in { animation: none; }
          .ch-gold-text, [class*="animate-[ch-"] { animation: none !important; }
        }
      `}</style>

      {/* Cross-fading slide backdrop */}
      {slides.map((slide, i) => (
        <div
          key={slide.badgeTitle}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-30 transition-opacity duration-700 ease-out ${i === active ? "opacity-25 lg:opacity-35" : "opacity-0"
            }`}
        >
          <Image
            src={slide.image}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            className="object-cover"
          />
        </div>
      ))}

      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-[#0B0B0B]/85 via-[#0B0B0B]/75 to-[#0B0B0B] lg:bg-gradient-to-r lg:from-[#0B0B0B] lg:via-[#0B0B0B]/90 lg:to-[#0B0B0B]/45" />
      <div className="absolute inset-x-0 bottom-0 -z-20 h-40 bg-gradient-to-t from-[#0B0B0B] to-transparent" />
      <div className="absolute -left-40 top-1/4 -z-10 h-[520px] w-[520px] rounded-full bg-[#D4AF37]/10 blur-[140px]" />
      <div className="absolute -right-32 bottom-10 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/20 blur-[140px]" />
      <div
        className="absolute inset-0 -z-10 hidden opacity-[0.04] lg:block"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-6 px-4 pb-6 pt-5 sm:px-6 sm:pb-8 sm:pt-7 lg:min-h-[calc(100svh-110px)] lg:max-h-[820px] lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-16 lg:pb-24 lg:pt-8">
          {/* LEFT: animated slide copy + controls */}
          <div className="max-w-2xl">
            <div key={active} className="ch-slide-in">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-white/[0.04] py-1 pl-2 pr-3.5 backdrop-blur sm:mb-4 sm:py-1.5 sm:pl-2.5 sm:pr-4">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2E7D32]/30 sm:h-6 sm:w-6">
                    <Leaf size={12} className="text-[#7BC47F]" />
                  </span>
                    <p className="text-[10px] font-medium uppercase tracking-[2.5px] text-[#D4AF37] sm:text-[11px] sm:tracking-[3.5px]">
                      {current.eyebrow}
                    </p>
                </div>

                  <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[66px] xl:text-[74px]">
                    {current.titleTop}
                    <span className="ch-gold-text block pb-1">
                      {current.titleAccent}
                    </span>
                  </h1>

                    <p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:mt-4 sm:text-base sm:leading-8">
                      {current.description}
                    </p>
                  </div>

                      {/* Mobile slide showcase card: clean photography with integrated prev/next */}
                      <div className="relative mt-5 overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-[#121212] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)] lg:hidden">
                        <div className="relative aspect-[4/3] w-full sm:aspect-[16/9]">
                          {slides.map((slide, i) => (
                            <div
                              key={slide.badgeTitle}
                              aria-hidden={i !== active}
                              className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${i === active ? "scale-100 opacity-100" : "scale-105 opacity-0"
                                }`}
                            >
                              <Image
                                src={slide.image}
                                alt={slide.imageAlt}
                                fill
                                priority={i === 0}
                                sizes="(max-width: 1023px) 94vw, 1px"
                                className="object-cover"
                              />
                            </div>
                          ))}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0B]/95 via-[#0B0B0B]/20 to-transparent" />

                            <span className="absolute left-3.5 top-3.5 rounded-full border border-[#D4AF37]/40 bg-[#0B0B0B]/70 px-3 py-1 text-[10px] font-medium uppercase tracking-[2px] text-[#D4AF37] backdrop-blur-md">
                              {current.tag}
                            </span>

                            <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
                              <div>
                                  <p className="font-heading text-lg font-semibold tracking-tight text-white">
                                    {current.badgeTitle}
                                  </p>
                                    <p className="text-[10px] uppercase tracking-[2px] text-[#D4AF37]">
                                      {current.badgeSub}
                                    </p>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => go(active - 1)}
                                      aria-label="Previous slide"
                                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0B0B0B]/75 text-white backdrop-blur-md transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                    >
                                      <ChevronLeft size={16} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => go(active + 1)}
                                      aria-label="Next slide"
                                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#0B0B0B]/75 text-white backdrop-blur-md transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                    >
                                      <ChevronRight size={16} />
                                    </button>
                                  </div>
                              </div>
                            </div>
                          </div>

                          {/* CTAs */}
                            <div className="mt-5 grid grid-cols-[1.25fr_1fr] gap-3 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-4">
                              <Link
                                href={current.ctaHref}
                                className="group relative inline-flex min-h-[46px] items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-4 py-2.5 text-xs font-semibold text-black shadow-[0_10px_40px_-10px_rgba(212,175,55,0.7)] transition duration-300 hover:shadow-[0_16px_50px_-8px_rgba(212,175,55,0.9)] sm:min-h-[48px] sm:gap-4 sm:px-7 sm:py-3.5 sm:text-sm"
                              >
                                <span>{current.ctaLabel}</span>
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black/90 text-[#D4AF37] transition-transform duration-300 group-hover:translate-x-1 sm:h-7 sm:w-7">
                                  <ArrowRight size={13} />
                                </span>
                              </Link>

                              <Link
                                href="/about"
                                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/20 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white/90 backdrop-blur transition hover:border-[#D4AF37] hover:text-[#D4AF37] sm:min-h-[48px] sm:px-7 sm:py-3.5 sm:text-sm"
                              >
                                Our Story
                              </Link>
                            </div>

                              {/* Desktop prev/next slide controls */}
                              <div className="mt-6 hidden items-center gap-2 lg:flex">
                                <button
                                  type="button"
                                  onClick={() => go(active - 1)}
                                  aria-label="Previous slide"
                                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-white/75 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                >
                                  <ChevronLeft size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => go(active + 1)}
                                  aria-label="Next slide"
                                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-white/75 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                                >
                                  <ChevronRight size={16} />
                                </button>
                              </div>

                              {/* Architectural trust strip */}
                                <div className="mt-4 grid max-w-xl grid-cols-3 divide-x divide-white/10 rounded-xl border border-white/10 bg-white/[0.03] backdrop-blur sm:mt-6 sm:gap-3 sm:divide-x-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:backdrop-blur-none">
                                  {trust.map(({ icon: Icon, title, label }) => (
                                    <div
                                      key={title}
                                      className="flex flex-col items-center px-1.5 py-2 text-center sm:items-start sm:rounded-2xl sm:border sm:border-white/10 sm:bg-white/[0.03] sm:p-3.5 sm:text-left sm:backdrop-blur sm:transition sm:hover:border-[#D4AF37]/40 sm:hover:bg-white/[0.06]"
                                    >
                                      <div className="flex items-center gap-1 sm:block">
                                        <Icon size={13} className="shrink-0 text-[#D4AF37] sm:h-4 sm:w-4" />
                                        <p className="font-heading text-[11px] font-semibold tracking-tight text-white sm:mt-2 sm:text-base lg:text-lg">
                                          {title}
                                        </p>
                                      </div>
                                      <p className="mt-0.5 text-[9.5px] leading-3 text-white/55 sm:text-[11px] sm:leading-4">
                                        {label}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* RIGHT: desktop visual slider */}
                              <div className="relative mx-auto hidden w-full max-w-[380px] lg:block xl:max-w-[440px]">
                                <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-[#D4AF37]/10 blur-3xl" />

                                {/* Arch frame */}
                                <div className="relative aspect-[4/5] max-h-[54svh] w-full rounded-t-[999px] rounded-b-[36px] border border-[#D4AF37]/40 p-3">
                                  <div className="relative h-full w-full overflow-hidden rounded-t-[999px] rounded-b-[26px] border border-[#D4AF37]/20 bg-[#121212]">
                                    {slides.map((slide, i) => (
                                      <div
                                        key={slide.badgeTitle}
                                        aria-hidden={i !== active}
                                        className={`absolute inset-0 transition-[opacity,transform] duration-700 ease-out ${i === active ? "scale-100 opacity-100" : "scale-105 opacity-0"
                                          }`}
                                      >
                                        <Image
                                          src={slide.image}
                                          alt={slide.imageAlt}
                                          fill
                                          priority={i === 0}
                                          sizes="(min-width: 1280px) 420px, 360px"
                                          className="object-cover"
                                        />
                                      </div>
                                    ))}
                                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15" />
                                  </div>
                                </div>

                                {/* Crest seal */}
                                <div className="absolute -right-6 top-14 flex h-28 w-28 flex-col items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#0B0B0B]/90 text-center backdrop-blur">
                                  <Award size={18} className="text-[#D4AF37]" />
                                  <span className="mt-1 font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
                                    C&amp;C
                                  </span>
                                  <span className="mt-0.5 text-[7px] uppercase tracking-[2.5px] text-white/60">
                                    Elite Bazaar
                                  </span>
                                </div>

                                {/* Quality card */}
                                <div className="absolute -left-10 top-1/3 animate-[ch-float_6s_ease-in-out_infinite] rounded-2xl border border-white/15 bg-[#0B0B0B]/75 p-4 shadow-2xl backdrop-blur-xl">
                                  <div className="flex items-center gap-3">
                                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D4AF37]/15">
                                      <ShieldCheck size={20} className="text-[#D4AF37]" />
                                    </span>
                                    <div>
                                      <p className="text-sm font-semibold">{current.badgeTitle}</p>
                                      <p className="text-[11px] text-white/55">{current.badgeSub}</p>
                                    </div>
                                  </div>
                                </div>

                                {/* Rating / brand card */}
                                <div className="absolute -bottom-6 -right-4 animate-[ch-float_7s_ease-in-out_infinite_1s] rounded-2xl border border-[#D4AF37]/40 bg-[#0B0B0B]/85 px-6 py-4 shadow-2xl backdrop-blur-xl">
                                  <div className="flex gap-0.5 text-[#D4AF37]">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                      <Star key={i} size={13} fill="currentColor" />
                                    ))}
                                  </div>
                                  <p className="mt-2 font-heading text-xl font-semibold tracking-tight text-[#D4AF37]">
                                    Crunch &amp; Clove
                                  </p>
                                  <p className="mt-1 text-[9px] tracking-[3px] text-white/60">
                                    EVERY BITE MATTERS
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Flavour marquee */}
                            <div className="border-y border-[#D4AF37]/20 bg-[#0B0B0B]/80 backdrop-blur lg:absolute lg:inset-x-0 lg:bottom-0">
                              <div className="overflow-hidden py-2.5 sm:py-4">
                                <div className="flex w-max animate-[ch-marquee_30s_linear_infinite] items-center gap-12 whitespace-nowrap">
                                  {[...flavours, ...flavours, ...flavours, ...flavours].map((f, i) => (
                                    <div key={i} className="flex items-center gap-12">
                                      <span className="text-xs uppercase tracking-[4px] text-white/70">
                                        {f.name} Cashews
                                      </span>
                                      <Leaf size={14} className="text-[#2E7D32]" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </section>
                          );
}
