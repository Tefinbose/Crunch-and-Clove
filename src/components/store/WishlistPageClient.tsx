"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";
import { useWishlist } from "@/components/store/WishlistProvider";

export default function WishlistPageClient() {
  const { authenticated, loading: cartLoading, addItem } = useCart();
  const { items, loading: wishLoading, removeWishlistItem } = useWishlist();
  const [addedProductId, setAddedProductId] = useState<string | null>(null);

  if (cartLoading || (authenticated && wishLoading)) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1440px] space-y-4">
          <div className="h-10 w-56 animate-pulse rounded-xl bg-white" />
          <div className="h-56 animate-pulse rounded-3xl bg-white" />
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-20 text-white sm:px-8 lg:px-16">
        <div className="mx-auto max-w-lg rounded-3xl border border-[#D4AF37]/25 bg-white/[0.03] p-8 text-center">
          <Heart size={30} className="mx-auto text-[#D4AF37]" />
          <h1 className="mt-4 font-heading text-3xl font-semibold">
            Sign in to View Your Wishlist
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Save your favourite cashew flavours across devices and move them to
            your bag anytime.
          </p>
          <Link
            href="/account?tab=wishlist&next=%2Faccount%2Fwishlist"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-black"
          >
            Sign In / Create Account
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 text-[#0B0B0B] sm:px-8 lg:px-16">
      <div className="mx-auto max-w-[1440px]">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-gray-500 hover:text-[#0B0B0B]"
        >
          <ArrowLeft size={14} /> Back to Account
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#0B0B0B]/10 pb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
              Saved Favourites
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold tracking-tight">
              Your Wishlist
            </h1>
          </div>
          <Link
            href="/shop"
            className="text-xs font-semibold uppercase tracking-wider text-[#0B0B0B] hover:text-[#A87C1D]"
          >
            Explore Shop &rarr;
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-20 text-center">
            <Heart size={30} className="mx-auto text-gray-300" />
            <h2 className="mt-4 font-heading text-2xl font-semibold">
              Your wishlist is empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Tap the heart icon on any cashew variety to save it for later.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-full bg-[#0B0B0B] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              Browse Flavours
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((w) => {
              const v = w.product.defaultVariant;
              const canAdd = Boolean(w.isAvailable && v && v.isPurchasable);
              return (
                <article
                  key={w.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-[#0B0B0B]/10 bg-white"
                >
                  <Link
                    href={`/shop/${w.product.slug}`}
                    className="relative aspect-[4/5] bg-[#0B0B0B]"
                  >
                    <Image
                      src={w.product.primaryImage}
                      alt={w.product.name}
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[10px] uppercase tracking-[2.5px] text-[#A87C1D]">
                      {w.product.categoryName}
                    </p>
                    <Link
                      href={`/shop/${w.product.slug}`}
                      className="mt-1 font-heading text-xl font-semibold tracking-tight text-[#0B0B0B] hover:text-[#A87C1D]"
                    >
                      {w.product.name}
                    </Link>
                    <p className="mt-2 font-body text-sm font-semibold tabular-nums text-[#0B0B0B]">
                      {w.product.startingPrice !== null
                        ? `From ₹${w.product.startingPrice}`
                        : "Unavailable"}
                    </p>

                    <div className="mt-auto flex items-center gap-2 pt-5">
                      <button
                        type="button"
                        disabled={!canAdd}
                        onClick={async () => {
                          if (!v || !v.isPurchasable) return;
                          await addItem({
                            slug: w.product.slug,
                            sku: v.sku,
                            name: w.product.name,
                            weightLabel: v.weightLabel,
                            image: w.product.primaryImage,
                            price: v.price,
                          });
                          setAddedProductId(w.productId);
                          setTimeout(() => setAddedProductId(null), 1500);
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0B0B0B] py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                      >
                        <ShoppingBag size={13} />
                        {addedProductId === w.productId
                          ? "Added"
                          : canAdd
                            ? "Add to Bag"
                            : "Out of Stock"}
                      </button>

                      <button
                        type="button"
                        onClick={() => removeWishlistItem(w.id)}
                        aria-label={`Remove ${w.product.name} from wishlist`}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:border-red-200 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

