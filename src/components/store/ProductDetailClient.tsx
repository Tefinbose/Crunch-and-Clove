"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { useCart } from "@/components/store/CartProvider";

export default function ProductDetailClient({
  product,
  related,
}: {
  product: CatalogProduct;
  related: CatalogProduct[];
}) {
  const { addItem } = useCart();
  const [variantIdx, setVariantIdx] = useState(1);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = product.variants[variantIdx] ?? product.variants[0];

  const handleAdd = () => {
    addItem(
      {
        slug: product.slug,
        sku: variant.sku,
        name: product.name,
        weightLabel: variant.label,
        image: product.image,
        price: variant.price,
      },
      qty,
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <>
      <section className="bg-[#0B0B0B] px-5 pb-14 pt-8 text-white sm:px-8 lg:flex lg:min-h-[calc(100svh-74px)] lg:items-center lg:px-16 lg:py-8">
        <div className="mx-auto w-full max-w-[1440px]">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-white/55 transition hover:text-[#D4AF37]"
          >
            <ArrowLeft size={14} />
            Back to Shop
          </Link>

          <div className="mt-6 grid items-center gap-10 lg:grid-cols-12">
            {/* Image */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto aspect-square max-w-[440px] lg:max-h-[54svh] overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#141414]">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 520px, 95vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>
            </div>

            {/* Info */}
            <div className="lg:col-span-6">
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[2.5px] text-white">
                {product.tag}
              </span>

              <h1 className="mt-5 font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-2 text-sm italic text-[#D4AF37]">
                {product.tagline}
              </p>

              <p className="mt-6 max-w-xl text-sm leading-7 text-white/65">
                {product.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-[2.5px] text-white/50">
                <span>
                  {product.spice === 0
                    ? "Mild & Natural"
                    : `Heat Level ${product.spice} of 3`}
                </span>
                <span className="h-3 w-px bg-white/15" />
                <span>SKU: {variant.sku}</span>
              </div>

              {/* Pack selection */}
              <div className="mt-8">
                <p className="text-[11px] uppercase tracking-[2.5px] text-white/50">
                  Select Pack Size
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {product.variants.map((v, i) => {
                    const active = i === variantIdx;
                    return (
                      <button
                        key={v.sku}
                        type="button"
                        onClick={() => setVariantIdx(i)}
                        className={`rounded-full border px-5 py-2.5 text-xs font-medium transition ${
                          active
                            ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                            : "border-white/15 bg-white/[0.03] text-white/75 hover:border-[#D4AF37]/60"
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price + Quantity + CTA */}
              <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-8">
                <div className="mr-4">
                  <p className="text-[10px] uppercase tracking-[2.5px] text-white/40">
                    Price
                  </p>
                  <p className="mt-1 font-body text-2xl font-semibold tabular-nums text-[#D4AF37]">
                    {variant.price !== null
                      ? `₹${variant.price * qty}`
                      : "Coming soon"}
                  </p>
                </div>

                <div className="flex items-center rounded-full border border-white/15 bg-white/[0.04] px-2 py-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-[#D4AF37]"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 text-center text-sm font-medium">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQty((q) => q + 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-[#D4AF37]"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAdd}
                  className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold uppercase tracking-[2px] transition sm:flex-initial ${
                    added
                      ? "bg-[#2E7D32] text-white"
                      : "bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] text-black hover:shadow-[0_12px_32px_-8px_rgba(212,175,55,0.85)]"
                  }`}
                >
                  {added ? "Added to Bag" : "Add to Bag"}
                  <ArrowRight size={14} />
                </button>
              </div>

              {/* Details */}
              <div className="mt-10 space-y-5 border-t border-white/10 pt-8 text-xs leading-6 text-white/60">
                <div>
                  <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                    Ingredients
                  </h2>
                  <p className="mt-1.5">{product.ingredients}</p>
                </div>
                <div>
                  <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                    Allergen Information
                  </h2>
                  <p className="mt-1.5">{product.allergenInfo}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related products */}
      <section className="bg-[#F7F5EF] px-5 py-20 text-[#0B0B0B] sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-10 flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[3.5px] text-[#2E7D32]">
                More From Crunch &amp; Clove
              </p>
              <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                Explore Other Flavours
              </h2>
            </div>
            <Link
              href="/shop"
              className="hidden items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0B0B0B] hover:text-[#A87C1D] sm:inline-flex"
            >
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/shop/${item.slug}`}
                className="group overflow-hidden rounded-3xl border border-[#0B0B0B]/10 bg-white transition hover:-translate-y-1 hover:border-[#D4AF37]/60"
              >
                <div className="relative aspect-[4/3] bg-[#0B0B0B]">
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(min-width: 640px) 33vw, 100vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <p className="text-[10px] uppercase tracking-[2.5px] text-[#A87C1D]">
                    {item.tag}
                  </p>
                  <h3 className="mt-1 font-heading text-xl font-semibold tracking-tight text-[#0B0B0B]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500">{item.tagline}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

