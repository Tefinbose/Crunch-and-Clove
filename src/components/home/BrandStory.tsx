import Link from "next/link";
import { ArrowRight, Award, Leaf } from "lucide-react";
import {
  getStorefrontHomepageConfig,
  type HomepageConfigDTO,
} from "@/lib/services/content.service";

const FEATURE_ICONS = [
  { Icon: Leaf, iconClass: "text-[#4CAF50]" },
  { Icon: Award, iconClass: "text-[#D4AF37]" },
] as const;

const goldText: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(100deg,#A87C1D 0%,#D4AF37 30%,#F7E39A 50%,#D4AF37 70%,#A87C1D 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

export default async function BrandStory({
  config,
}: {
  config?: HomepageConfigDTO["brandStory"];
}) {
  const story =
    config ?? (await getStorefrontHomepageConfig()).brandStory;

  const pillars = story.pillarsLine
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section className="relative isolate flex items-center overflow-hidden bg-[#0B0B0B] px-5 py-14 text-white sm:px-8 lg:h-[calc(100svh-74px)] lg:min-h-[600px] lg:max-h-[820px] lg:px-16 lg:py-10">
      {/* Ambient background */}
      <div className="pointer-events-none absolute -left-40 top-10 -z-10 h-[460px] w-[460px] rounded-full bg-[#D4AF37]/[0.08] blur-[150px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 -z-10 h-[460px] w-[460px] rounded-full bg-[#2E7D32]/[0.15] blur-[150px]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/40 to-transparent" />

      <div className="mx-auto grid w-full max-w-[1440px] items-center gap-16 lg:grid-cols-12 lg:gap-12">
        {/* Visual */}
        <div className="relative mx-auto w-full max-w-[300px] sm:max-w-sm lg:col-span-5 lg:max-w-[400px] xl:max-w-[440px]">
          {/* Offset gold frame */}
          <div className="absolute -left-3 -top-3 h-full w-full rounded-t-[999px] rounded-b-[28px] border border-[#D4AF37]/50" />

          {/* Arch image */}
          <div
            role="img"
            aria-label="Cashews, crafted with care"
            className="relative aspect-[4/5] w-full overflow-hidden rounded-t-[999px] rounded-b-[28px] bg-[#1a1a1a] bg-cover bg-center lg:aspect-auto lg:h-[min(56svh,500px)]"
            style={{ backgroundImage: `url('${story.image}')` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />
          </div>

          {/* Crest seal */}
          <div className="absolute -right-4 -top-5 hidden h-28 w-28 flex-col items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#0B0B0B] text-center sm:flex lg:-right-6">
            <Leaf size={16} className="text-[#2E7D32]" />
            <span className="mt-1 font-heading text-2xl font-semibold tracking-tight text-[#D4AF37]">
              C&amp;C
            </span>
            <span className="mt-0.5 text-[7px] uppercase tracking-[2.5px] text-white/60">
              Elite Bazaar
            </span>
          </div>

          {/* Pillars card */}
          <div className="absolute bottom-3 right-3 rounded-2xl border border-[#D4AF37]/40 bg-[#0B0B0B]/90 px-4 py-3.5 backdrop-blur sm:-bottom-6 sm:-right-6 sm:p-6">
            <p
              className="font-heading text-2xl font-semibold tracking-tight"
              style={goldText}
            >
              C&amp;C
            </p>
            <p className="mt-1 text-[9px] uppercase tracking-[3px] text-white/80">
              {story.pillarsLine}
            </p>
          </div>
        </div>

        {/* Copy */}
        <div className="lg:col-span-7 lg:pl-8">
          <p className="mb-4 flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
            <span className="h-px w-10 bg-[#D4AF37]" />
            {story.eyebrow}
          </p>

          <h2 className="font-heading text-4xl font-semibold leading-[1.06] tracking-tight sm:text-5xl lg:text-[52px]">
            {story.headingTop}
            <span className="block" style={goldText}>
              {story.headingAccent}
            </span>
          </h2>

          <p className="mt-4 max-w-xl text-sm leading-7 text-white/60">
            {story.paragraph}
          </p>

          {/* Feature cards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {story.values.map((val, idx) => {
              const { Icon, iconClass } =
                FEATURE_ICONS[idx % FEATURE_ICONS.length];
              return (
                <div
                  key={`${val.title}-${idx}`}
                  className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:bg-white/[0.06]"
                >
                  <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.06] ring-1 ring-white/10 transition group-hover:ring-[#D4AF37]/50">
                    <Icon size={18} className={iconClass} />
                  </span>
                  <h3 className="font-heading text-lg font-semibold tracking-tight text-[#D4AF37] lg:text-xl">
                    {val.title}
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-white/50">
                    {val.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* CTA + pillars */}
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href={story.ctaLink}
              className="group inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full bg-[#D4AF37] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-black transition duration-300 hover:bg-[#F7E39A] sm:w-auto"
            >
              {story.ctaLabel}
              <ArrowRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>

            <ul className="flex items-center gap-3 text-[10px] uppercase tracking-[3px] text-white/40">
              {pillars.map((p, i) => (
                <li key={`${p}-${i}`} className="flex items-center gap-3">
                  {i > 0 && <span className="h-3 w-px bg-[#D4AF37]/40" />}
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
