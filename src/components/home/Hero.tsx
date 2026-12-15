import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, Leaf, ShieldCheck, Sparkles, Star } from "lucide-react";

const flavours = [
  { name: "Chilli Dry Roasted" },
  { name: "Pepper" },
  { name: "Plain" },
  { name: "Toasted" },
];

const trust = [
  { icon: Sparkles, title: "Premium", label: "Hand-selected quality" },
  { icon: Leaf, title: "Natural", label: "Pure, honest goodness" },
  { icon: ShieldCheck, title: "Perfect", label: "Crunch in every bite" },
];

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-[#0B0B0B] text-white">
      {/* Scoped animations (no extra dependencies) */}
      <style>{`
        @keyframes ch-fade-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
        @keyframes ch-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes ch-marquee { to { transform: translateX(-50%); } }
        @keyframes ch-shine { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
        .ch-fade-up { opacity: 0; animation: ch-fade-up .9s cubic-bezier(.2,.7,.2,1) forwards; }
        .ch-gold-text {
          background-image: linear-gradient(100deg, #A87C1D 0%, #D4AF37 25%, #F7E39A 50%, #D4AF37 75%, #A87C1D 100%);
          background-size: 200% auto;
          -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: ch-shine 6s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .ch-fade-up { opacity: 1; animation: none; }
          .ch-gold-text, [class*="animate-[ch-"] { animation: none !important; }
        }
      `}</style>

      {/* Background layers */}
      <div
        className="absolute inset-0 -z-30 bg-cover bg-center opacity-40"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1579282940319-c483172dd0f2?auto=format&fit=crop&w=2200&q=85')",
        }}
      />
      <div className="absolute inset-0 -z-20 bg-gradient-to-r from-[#0B0B0B] via-[#0B0B0B]/90 to-[#0B0B0B]/40" />
      <div className="absolute inset-x-0 bottom-0 -z-20 h-40 bg-gradient-to-t from-[#0B0B0B] to-transparent" />
      <div className="absolute -left-40 top-1/4 -z-10 h-[520px] w-[520px] rounded-full bg-[#D4AF37]/10 blur-[140px]" />
      <div className="absolute -right-32 bottom-10 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/20 blur-[140px]" />
      <div
        className="absolute inset-0 -z-10 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <div className="mx-auto grid w-full max-w-[1440px] items-center gap-8 px-5 pb-20 pt-8 sm:px-6 lg:min-h-[calc(100svh-110px)] lg:max-h-[820px] lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-16 lg:pb-24 lg:pt-8">
        {/* LEFT: content */}
        <div className="max-w-2xl">
          <div
            className="ch-fade-up mb-5 inline-flex items-center gap-2.5 rounded-full border border-[#D4AF37]/30 bg-white/[0.03] py-1.5 pl-2.5 pr-4 backdrop-blur"
            style={{ animationDelay: "0.05s" }}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2E7D32]/30">
              <Leaf size={13} className="text-[#7BC47F]" />
            </span>
            <p className="text-[10px] font-medium uppercase tracking-[3px] text-[#D4AF37] sm:text-[11px] sm:tracking-[3.5px]">
              Purely Crafted — Naturally Crisp
            </p>
          </div>

          <h1
            className="ch-fade-up font-heading text-[40px] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[68px] xl:text-[78px]"
            style={{ animationDelay: "0.15s" }}
          >
            A Taste of
            <span className="ch-gold-text block pb-1.5">
              Pure Indulgence.
            </span>
          </h1>

          <p
            className="ch-fade-up mt-4 max-w-xl text-sm leading-7 text-white/65 sm:mt-5 sm:text-base sm:leading-8"
            style={{ animationDelay: "0.3s" }}
          >
            Discover the art of exceptional snacking. Premium cashews, slow
            roasted and thoughtfully crafted for moments worth savouring.
          </p>

          {/* Compact mobile showcase card */}
          <div className="ch-fade-up relative mt-6 overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#121212] lg:hidden" style={{ animationDelay: "0.35s" }}>
            <div className="relative aspect-[16/9] w-full">
              <Image
                src="https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=900&q=85"
                alt="Crunch & Clove roasted cashews"
                fill
                priority
                sizes="(max-width: 1023px) 92vw, 1px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-3">
                <div>
                  <p className="font-heading text-lg font-semibold tracking-tight text-[#D4AF37]">
                    Crunch &amp; Clove
                  </p>
                  <p className="text-[10px] uppercase tracking-[2.5px] text-white/75">
                    200 g — Resealable Pouch
                  </p>
                </div>
                <span className="rounded-full border border-[#D4AF37]/40 bg-black/60 px-3 py-1 text-[10px] uppercase tracking-[2px] text-[#D4AF37] backdrop-blur">
                  4 Flavours
                </span>
              </div>
            </div>
          </div>

          <div
            className="ch-fade-up mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
            style={{ animationDelay: "0.45s" }}
          >
            <Link
              href="/shop"
              className="group relative inline-flex min-h-[48px] w-full items-center justify-center gap-4 overflow-hidden rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-7 py-3.5 text-sm font-semibold text-black shadow-[0_10px_40px_-10px_rgba(212,175,55,0.7)] transition duration-300 hover:shadow-[0_16px_50px_-8px_rgba(212,175,55,0.9)] sm:w-auto"
            >
              Explore Collection
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-black/90 text-[#D4AF37] transition-transform duration-300 group-hover:translate-x-1">
                <ArrowRight size={15} />
              </span>
            </Link>

            <Link
              href="/about"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-white/20 bg-white/[0.03] px-7 py-3.5 text-sm font-medium text-white/85 backdrop-blur transition hover:border-[#D4AF37] hover:text-[#D4AF37] sm:w-auto"
            >
              Discover Our Story
            </Link>
          </div>

          <div
            className="ch-fade-up mt-7 grid max-w-xl grid-cols-3 gap-2 sm:mt-9 sm:gap-3"
            style={{ animationDelay: "0.6s" }}
          >
            {trust.map(({ icon: Icon, title, label }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 backdrop-blur transition hover:border-[#D4AF37]/40 hover:bg-white/[0.06] sm:p-3.5"
              >
                <Icon size={16} className="text-[#D4AF37]" />
                <p className="mt-2 font-heading text-sm font-semibold tracking-tight text-white sm:text-base lg:text-lg">{title}</p>
                <p className="mt-0.5 text-[10px] leading-4 text-white/50 sm:text-[11px]">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: visual */}
        <div
          className="ch-fade-up relative mx-auto hidden w-full max-w-[380px] xl:max-w-[440px] lg:block"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="absolute inset-0 -z-10 scale-110 rounded-full bg-[#D4AF37]/10 blur-3xl" />

          {/* Arch frame */}
          <div className="relative aspect-[4/5] max-h-[56svh] w-full rounded-t-[999px] rounded-b-[36px] border border-[#D4AF37]/40 p-3">
            <div className="relative h-full w-full overflow-hidden rounded-t-[999px] rounded-b-[26px] border border-[#D4AF37]/20">
              <div
                className="h-full w-full bg-cover bg-center transition-transform duration-[1500ms] hover:scale-105"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1200&q=85')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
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
          <div className="absolute -left-10 top-1/3 animate-[ch-float_6s_ease-in-out_infinite] rounded-2xl border border-white/15 bg-[#0B0B0B]/70 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D4AF37]/15">
                <ShieldCheck size={20} className="text-[#D4AF37]" />
              </span>
              <div>
                <p className="text-sm font-semibold">Premium Quality</p>
                <p className="text-[11px] text-white/50">200 g — Resealable</p>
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
      <div className="absolute inset-x-0 bottom-0 border-y border-[#D4AF37]/20 bg-[#0B0B0B]/80 backdrop-blur">
        <div className="overflow-hidden py-4">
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