"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import {
  CATALOG_PRODUCTS,
  CATEGORY_LABELS,
  type CatalogProduct,
  type CategorySlug,
} from "@/lib/catalog";
import { useCart } from "@/components/store/CartProvider";

const categories: { key: "all" | CategorySlug; label: string }[] = [
  { key: "all", label: "All Flavours" },
  { key: "chilli", label: CATEGORY_LABELS.chilli },
  { key: "pepper", label: CATEGORY_LABELS.pepper },
  { key: "plain", label: CATEGORY_LABELS.plain },
  { key: "toasted", label: CATEGORY_LABELS.toasted },
];

function ProductCard({ product }: { product: CatalogProduct }) {
  const { addItem } = useCart();
  const [selectedIndex, setSelectedIndex] = useState(1); // default 200 g
  const [added, setAdded] = useState(false);

  const variant = product.variants[selectedIndex] ?? product.variants[0];

  const handleAdd = () => {
    addItem({
      slug: product.slug,
      sku: variant.sku,
      name: product.name,
      weightLabel: variant.label,
      image: product.image,
      price: variant.price,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-[#0B0B0B]/10 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/60 hover:shadow-[0_24px_50px_-24px_rgba(11,11,11,0.35)]">
      <Link
        href={`/shop/${product.slug}`}
        className="relative aspect-[4/5] overflow-hidden bg-[#0B0B0B]"
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/15" />

        <span className="absolute left-4 top-4 rounded-full bg-[#0B0B0B]/85 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[2.5px] text-white backdrop-blur">
          {product.tag}
        </span>

        <span className="absolute bottom-4 left-4 text-[10px] uppercase tracking-[2.5px] text-white/80">
          {product.spice === 0 ? "Mild & Natural" : `Spice Level ${product.spice}/3`}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <Link href={`/shop/${product.slug}`} className="block">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-[#0B0B0B] transition-colors group-hover:text-[#A87C1D]">
            {product.name}
          </h2>
        </Link>
        <p className="mt-1.5 text-xs leading-6 text-gray-500">
          {product.tagline}
        </p>

        {/* Pack selector */}
        <div className="mt-5 flex flex-wrap gap-2">
          {product.variants.map((v, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={v.sku}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                  active
                    ? "border-[#0B0B0B] bg-[#0B0B0B] text-[#D4AF37]"
                    : "border-gray-200 text-gray-600 hover:border-[#D4AF37]"
                }`}
              >
                {v.weightGrams} g
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-6">
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            <span className="font-body text-sm font-medium tabular-nums text-[#0B0B0B]">
              {variant.price !== null
                ? `₹${variant.price}`
                : "Price coming soon"}
            </span>
            <Link
              href={`/shop/${product.slug}`}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#2E7D32] transition hover:text-[#A87C1D]"
            >
              Details <ArrowRight size={13} />
            </Link>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`mt-4 min-h-[46px] w-full rounded-full py-3 text-xs font-semibold uppercase tracking-[2px] transition duration-200 ${
              added
                ? "bg-[#2E7D32] text-white"
                : "bg-[#0B0B0B] text-[#D4AF37] hover:bg-[#D4AF37] hover:text-black"
            }`}
          >
            {added ? "Added to Bag" : `Add ${variant.weightGrams} g to Bag`}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ShopCatalog() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeCategory = (searchParams.get("category") ?? "all").toLowerCase();
  const urlQuery = searchParams.get("q") ?? "";
  const [queryInput, setQueryInput] = useState(urlQuery);

  const normalizedQuery = urlQuery.trim().toLowerCase();

  const filtered = CATALOG_PRODUCTS.filter((p) => {
    const matchesCat =
      activeCategory === "all" || p.category === activeCategory;
    const matchesQuery =
      !normalizedQuery ||
      p.name.toLowerCase().includes(normalizedQuery) ||
      p.tagline.toLowerCase().includes(normalizedQuery) ||
      p.category.toLowerCase().includes(normalizedQuery);
    return matchesCat && matchesQuery;
  });

  const setFilter = (nextCat: string, nextQ: string) => {
    const params = new URLSearchParams();
    if (nextCat && nextCat !== "all") params.set("category", nextCat);
    if (nextQ.trim()) params.set("q", nextQ.trim());
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop", { scroll: false });
  };

  return (
    <section className="bg-[#F7F5EF] px-5 py-14 text-[#0B0B0B] sm:px-8 lg:px-16 lg:py-20">
      <div className="mx-auto max-w-[1440px]">
        {/* Controls bar */}
        <div className="flex flex-col justify-between gap-5 border-b border-[#0B0B0B]/10 pb-7 lg:flex-row lg:items-center lg:gap-6 lg:pb-8">
          <div className="-mx-5 flex flex-nowrap gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setFilter(cat.key, urlQuery)}
                  className={`min-h-[40px] shrink-0 rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-wider transition ${
                    isActive
                      ? "border-[#0B0B0B] bg-[#0B0B0B] text-[#D4AF37]"
                      : "border-[#0B0B0B]/15 bg-white text-[#0B0B0B]/70 hover:border-[#D4AF37] hover:text-[#0B0B0B]"
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilter(activeCategory, queryInput);
            }}
            className="flex w-full items-center gap-2 rounded-full border border-[#0B0B0B]/15 bg-white px-4 py-2 focus-within:border-[#D4AF37] lg:w-80"
          >
            <Search size={16} className="shrink-0 text-gray-400" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search flavours..."
              className="w-full bg-transparent text-sm text-[#0B0B0B] placeholder:text-gray-400 focus:outline-none"
            />
            {(urlQuery || activeCategory !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setQueryInput("");
                  setFilter("all", "");
                }}
                aria-label="Reset filters"
                className="rounded-full p-1 text-gray-400 hover:text-[#0B0B0B]"
              >
                <X size={15} />
              </button>
            )}
          </form>
        </div>

        {/* Result count */}
        <div className="mt-6 flex items-center justify-between text-xs uppercase tracking-[2.5px] text-gray-500">
          <span>
            Showing {filtered.length} of {CATALOG_PRODUCTS.length} varieties
          </span>
          {urlQuery && <span>Search: &ldquo;{urlQuery}&rdquo;</span>}
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-16 text-center">
            <h2 className="font-heading text-3xl font-semibold tracking-tight text-[#0B0B0B]">
              No matching flavours found
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-gray-500">
              Try clearing your search filter to explore all roasted and plain
              cashew selections.
            </p>
            <button
              type="button"
              onClick={() => {
                setQueryInput("");
                setFilter("all", "");
              }}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black"
            >
              Show All Flavours
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

