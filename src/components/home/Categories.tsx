import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Leaf } from "lucide-react";

type Category = {
  name: string;
  subtitle: string;
  image: string;
  href: string;
  accent: string;
};

const categories: Category[] = [
  {
    name: "Chilli Cashews",
    subtitle: "Boldly spiced. Perfectly roasted.",
    image:
      "https://images.unsplash.com/photo-1490026220125-b42f3d66abd6?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=chilli",
    accent: "#E53935",
  },
  {
    name: "Pepper Cashews",
    subtitle: "A peppery delight.",
    image:
      "https://images.unsplash.com/photo-1509358271058-acd22cc93898?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=pepper",
    accent: "#6B6258",
  },
  {
    name: "Plain Cashews",
    subtitle: "Simply wholesome.",
    image:
      "https://images.unsplash.com/photo-1788632204414-82c18a1acd12?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=plain",
    accent: "#3B5BDB",
  },
  {
    name: "Toasted Cashews",
    subtitle: "Golden crunch in every bite.",
    image:
      "https://images.unsplash.com/photo-1718915873518-b4320be0a6b0?auto=format&fit=crop&w=1000&q=85",
    href: "/shop?category=toasted",
    accent: "#C99A1B",
  },
];

export default function Categories() {
  return (
    <section className="relative isolate flex flex-col justify-center overflow-hidden bg-[#F7F5EF] px-5 py-14 sm:px-8 lg:h-[calc(100svh-74px)] lg:min-h-[600px] lg:max-h-[860px] lg:px-16 lg:py-10">
      {/* Soft decorative background */}
      <div className="pointer-events-none absolute -left-32 top-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#D4AF37]/15 blur-[140px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 -z-10 h-[420px] w-[420px] rounded-full bg-[#2E7D32]/10 blur-[140px]" />

      <div className="mx-auto w-full max-w-[1440px]">
        {/* Heading */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6 lg:mb-9">
          <div>
            <p className="mb-3 flex items-center gap-3 text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
              <Leaf size={14} />
              Discover our collection
            </p>
            <h2 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-[#0B0B0B] sm:text-5xl">
              Find your{" "}
              <span className="relative inline-block text-[#A87C1D]">
                favourite crunch
                <span className="absolute -bottom-1 left-0 h-[3px] w-full rounded-full bg-gradient-to-r from-[#D4AF37] to-transparent" />
              </span>
            </h2>
          </div>

          <div className="max-w-sm">
            <p className="text-sm leading-7 text-gray-500">
              Premium cashews, carefully crafted for every craving and every
              occasion.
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

        {/* Cards: smooth horizontal snap carousel on mobile, staggered grid on desktop */}
        <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 lg:gap-6">
          {categories.map((category, index) => (
            <Link
              href={category.href}
              key={category.name}
              style={{ ["--accent" as string]: category.accent }}
              className={`group relative block h-[370px] w-[78vw] max-w-[300px] shrink-0 snap-center overflow-hidden rounded-[26px] bg-[#E9E5DA] shadow-[0_20px_50px_-30px_rgba(0,0,0,0.5)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_40px_70px_-30px_var(--accent)] sm:h-[380px] sm:w-auto sm:max-w-none lg:h-[min(48svh,440px)] ${
                index % 2 === 1 ? "lg:translate-y-5 lg:hover:translate-y-3" : ""
              }`}
            >
              {/* Accent fallback / tint behind the photo */}
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 50% 30%, ${category.accent}66, #1a1a1a 75%)`,
                }}
              />
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                className="object-cover transition duration-[900ms] ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30" />

              {/* Big index number */}
              <span
                className="absolute right-5 top-3 font-heading text-7xl font-semibold leading-none tracking-tight text-transparent transition duration-500 group-hover:-translate-y-1"
                style={{ WebkitTextStroke: "1px rgba(255,255,255,0.45)" }}
              >
                0{index + 1}
              </span>

              {/* Corner arrow */}
              <span className="absolute left-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition duration-500 group-hover:bg-[#D4AF37] group-hover:text-black">
                <ArrowUpRight
                  size={19}
                  className="transition duration-500 group-hover:rotate-12"
                />
              </span>

              {/* Info panel */}
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/15 bg-black/35 p-5 text-white backdrop-blur-md transition duration-500 group-hover:bg-black/55">
                <p className="mb-2 text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                  Collection 0{index + 1}
                </p>
                <h3 className="font-heading text-2xl font-semibold leading-tight tracking-tight">
                  {category.name}
                </h3>
                <p className="mt-1.5 text-xs leading-5 text-white/70">
                  {category.subtitle}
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
          ))}
        </div>
      </div>
    </section>
  );
}