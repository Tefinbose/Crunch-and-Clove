"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Heart, Minus, Plus } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useWishlist } from "@/components/store/WishlistProvider";
import ProductReviewsSection from "@/components/store/ProductReviewsSection";
import type { StorefrontProductDTO } from "@/lib/services/storefront-catalog.service";
import type { PublicProductReviewsPayload } from "@/lib/services/review.service";

export default function ProductDetailClient({
  product,
  related,
  initialReviews = { averageRating: 0, reviewCount: 0, reviews: [] },
}: {
  product: StorefrontProductDTO;
  related: StorefrontProductDTO[];
  initialReviews?: PublicProductReviewsPayload;
}) {
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const initialVariantIdx = product.variants.findIndex((v) => v.isPurchasable);
  const [variantIdx, setVariantIdx] = useState(
    initialVariantIdx >= 0 ? initialVariantIdx : 0,
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [cartFeedback, setCartFeedback] = useState<string | null>(null);
  const saved = isWishlisted(product.id);

  const variant = product.variants[variantIdx] ?? product.variants[0] ?? null;
  const activeImage =
    product.images[selectedImageIdx]?.url ?? product.primaryImage;
  const canPurchase = Boolean(variant && variant.isPurchasable);
  const maxQty = variant ? Math.max(1, variant.stock) : 1;

  const badgeLabel = product.isBestSeller
    ? "Bestseller"
    : product.isNewArrival
      ? "New Arrival"
      : product.isFeatured
        ? "Signature"
        : product.category.name;

  const handleSelectVariant = (index: number) => {
    setVariantIdx(index);
    const nextVar = product.variants[index];
    if (nextVar && nextVar.stock > 0 && qty > nextVar.stock) {
      setQty(nextVar.stock);
    } else if (qty < 1) {
      setQty(1);
    }
  };

  const handleAdd = async () => {
    if (!variant || !variant.isPurchasable || variant.price === null) return;
    setCartFeedback(null);
    const clampedQty = Math.min(qty, variant.stock);
    const res = await addItem(
      {
        slug: product.slug,
        sku: variant.sku,
        name: product.name,
        weightLabel: variant.weightLabel,
        image: product.primaryImage,
        price: variant.price,
      },
      clampedQty,
    );
    if (!res.ok) {
      setCartFeedback(res.error ?? "Unable to add to bag");
      return;
    }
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
            {/* Image & Gallery Thumbnails */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto aspect-square max-w-[440px] lg:max-h-[54svh] overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#141414]">
                <Image
                  src={activeImage}
                  alt={product.images[selectedImageIdx]?.alt || product.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 520px, 95vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>

              {product.images.length > 1 && (
                <div className="mx-auto mt-4 flex max-w-[440px] justify-center gap-3 overflow-x-auto pb-1">
                  {product.images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSelectedImageIdx(i)}
                      aria-label={`View image ${i + 1}`}
                      className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border transition ${
                        i === selectedImageIdx
                          ? "border-[#D4AF37]"
                          : "border-white/15 opacity-60 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img.url}
                        alt={img.alt || product.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="lg:col-span-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[2.5px] text-white">
                  {badgeLabel}
                </span>
                <span className="text-[11px] uppercase tracking-[2.5px] text-white/45">
                  {product.category.name}
                </span>
              </div>

              <h1 className="mt-5 font-heading text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
                {product.name}
              </h1>
              {product.shortDescription && (
                <p className="mt-2 text-sm text-[#D4AF37]">
                  {product.shortDescription}
                </p>
              )}

              <p className="mt-6 max-w-xl text-sm leading-7 text-white/65">
                {product.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-[2.5px] text-white/50">
                <span>
                  {product.spiceLevel === 0
                    ? "Mild & Natural"
                    : `Heat Level ${product.spiceLevel} of 3`}
                </span>
                {variant && (
                  <>
                    <span className="h-3 w-px bg-white/15" />
                    <span>SKU: {variant.sku}</span>
                    <span className="h-3 w-px bg-white/15" />
                    <span
                      className={
                        variant.stock <= 0
                          ? "text-red-400"
                          : variant.stock <= variant.lowStockLimit
                            ? "text-amber-300"
                            : "text-emerald-400"
                      }
                    >
                      {variant.stock <= 0
                        ? "Out of Stock"
                        : variant.stock <= variant.lowStockLimit
                          ? `Low Stock (${variant.stock} left)`
                          : "In Stock"}
                    </span>
                  </>
                )}
              </div>

              {/* Pack selection */}
              {product.variants.length > 0 && (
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
                          onClick={() => handleSelectVariant(i)}
                          className={`rounded-full border px-5 py-2.5 text-xs font-medium transition ${
                            active
                              ? "border-[#D4AF37] bg-[#D4AF37] text-black"
                              : v.isPurchasable
                                ? "border-white/15 bg-white/[0.03] text-white/75 hover:border-[#D4AF37]/60"
                                : "border-white/10 bg-white/[0.02] text-white/35 line-through"
                          }`}
                        >
                          {v.weightLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Price + Quantity + CTA */}
              <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-white/10 pt-8">
                <div className="mr-4">
                  <p className="text-[10px] uppercase tracking-[2.5px] text-white/40">
                    Price
                  </p>
                  <div className="mt-1 flex items-baseline gap-2.5">
                    <p className="font-body text-2xl font-semibold tabular-nums text-[#D4AF37]">
                      {variant && variant.price !== null && variant.price > 0
                        ? `₹${variant.price * qty}`
                        : "Unavailable"}
                    </p>
                    {variant?.compareAtPrice &&
                      variant.price !== null &&
                      variant.compareAtPrice > variant.price && (
                        <p className="font-body text-sm tabular-nums text-white/40 line-through">
                          ₹{variant.compareAtPrice * qty}
                        </p>
                      )}
                  </div>
                </div>

                <div className="flex items-center rounded-full border border-white/15 bg-white/[0.04] px-2 py-1">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={!canPurchase || qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-[#D4AF37] disabled:opacity-35"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-9 text-center text-sm font-medium tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={!canPurchase || qty >= maxQty}
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:text-[#D4AF37] disabled:opacity-35"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!canPurchase}
                  onClick={handleAdd}
                  className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full px-8 py-3.5 text-xs font-semibold uppercase tracking-[2px] transition sm:flex-initial ${
                    !canPurchase
                      ? "cursor-not-allowed bg-white/10 text-white/40"
                      : added
                        ? "bg-[#2E7D32] text-white"
                        : "bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] text-black hover:shadow-[0_12px_32px_-8px_rgba(212,175,55,0.85)]"
                  }`}
                >
                  {!variant
                    ? "Unavailable"
                    : variant.price === null || variant.price <= 0
                      ? "Price Not Available"
                      : variant.stock <= 0
                        ? "Out of Stock"
                        : added
                          ? "Added to Bag"
                          : "Add to Bag"}
                  {canPurchase && <ArrowRight size={14} />}
                </button>

                <button
                  type="button"
                  aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                  onClick={() => toggleWishlist(product.id)}
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition ${
                    saved
                      ? "border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]"
                      : "border-white/15 bg-white/[0.04] text-white/75 hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  }`}
                >
                  <Heart size={17} fill={saved ? "currentColor" : "none"} />
                </button>
              </div>

              {cartFeedback && (
                <p className="mt-3 text-xs text-red-400">{cartFeedback}</p>
              )}

              {/* Details */}
              <div className="mt-10 space-y-5 border-t border-white/10 pt-8 text-xs leading-6 text-white/60">
                {product.ingredients && (
                  <div>
                    <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                      Ingredients
                    </h2>
                    <p className="mt-1.5">{product.ingredients}</p>
                  </div>
                )}
                {product.allergenInfo && (
                  <div>
                    <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                      Allergen Information
                    </h2>
                    <p className="mt-1.5">{product.allergenInfo}</p>
                  </div>
                )}
                {product.nutritionInfo && (
                  <div>
                    <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                      Nutritional Information
                    </h2>
                    <p className="mt-1.5 whitespace-pre-line">
                      {product.nutritionInfo}
                    </p>
                  </div>
                )}
                {(product.storageInfo || product.shelfLife || product.originCountry) && (
                  <div className="grid gap-4 pt-1 sm:grid-cols-3">
                    {product.originCountry && (
                      <div>
                        <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                          Origin
                        </h2>
                        <p className="mt-1">{product.originCountry}</p>
                      </div>
                    )}
                    {product.shelfLife && (
                      <div>
                        <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                          Shelf Life
                        </h2>
                        <p className="mt-1">{product.shelfLife}</p>
                      </div>
                    )}
                    {product.storageInfo && (
                      <div>
                        <h2 className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                          Storage
                        </h2>
                        <p className="mt-1">{product.storageInfo}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <ProductReviewsSection
        productSlug={product.slug}
        productName={product.name}
        initialData={initialReviews}
      />

      {/* Related products */}
      {related.length > 0 && (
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
                  key={item.id}
                  href={`/shop/${item.slug}`}
                  className="group overflow-hidden rounded-3xl border border-[#0B0B0B]/10 bg-white transition hover:-translate-y-1 hover:border-[#D4AF37]/60"
                >
                  <div className="relative aspect-[4/3] bg-[#0B0B0B]">
                    <Image
                      src={item.primaryImage}
                      alt={item.name}
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] uppercase tracking-[2.5px] text-[#A87C1D]">
                        {item.category.name}
                      </p>
                      {item.startingPrice !== null && (
                        <p className="text-xs font-semibold tabular-nums text-[#0B0B0B]">
                          From ₹{item.startingPrice}
                        </p>
                      )}
                    </div>
                    <h3 className="mt-1 font-heading text-xl font-semibold tracking-tight text-[#0B0B0B]">
                      {item.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-gray-500">
                      {item.shortDescription ?? item.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
