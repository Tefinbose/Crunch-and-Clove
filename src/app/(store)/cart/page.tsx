"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

export default function CartPage() {
  const { items, count, updateQuantity, removeItem, clearCart } = useCart();

  const hasUnpriced = items.some((i) => i.price === null);
  const subtotal = items.reduce(
    (sum, item) => sum + (item.price ?? 0) * item.quantity,
    0,
  );

  return (
    <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 text-[#0B0B0B] sm:px-8 lg:px-16 lg:py-20">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B0B0B]/10 pb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[4px] text-[#2E7D32]">
              Your Selection
            </p>
            <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight sm:text-5xl">
              Shopping Bag
            </h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs uppercase tracking-wider text-gray-500 transition hover:text-[#0B0B0B]"
            >
              Clear Bag
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-20 text-center">
            <h2 className="font-heading text-3xl font-semibold tracking-tight">Your bag is empty</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-gray-500">
              Explore our roasted, peppered, plain, and toasted cashew
              selections to start building your order.
            </p>
            <Link
              href="/shop"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#0B0B0B] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black"
            >
              Explore Collection
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            {/* Items */}
            <div className="space-y-4 lg:col-span-8">
              {items.map((item) => (
                <div
                  key={item.sku}
                  className="flex flex-col gap-5 rounded-3xl border border-[#0B0B0B]/10 bg-white p-5 sm:flex-row sm:items-center"
                >
                  <Link
                    href={`/shop/${item.slug}`}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#0B0B0B]"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/shop/${item.slug}`}
                      className="font-heading text-xl font-semibold tracking-tight text-[#0B0B0B] hover:text-[#A87C1D]"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      {item.weightLabel} / {item.sku}
                    </p>
                    <p className="mt-2 font-body text-xs font-medium tabular-nums text-[#0B0B0B]">
                      {item.price !== null
                        ? `₹${item.price * item.quantity}`
                        : "Price coming soon"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="flex items-center rounded-full border border-gray-200 px-2 py-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          updateQuantity(item.sku, item.quantity - 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 hover:text-[#0B0B0B]"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          updateQuantity(item.sku, item.quantity + 1)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 hover:text-[#0B0B0B]"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeItem(item.sku)}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-[#0B0B0B]"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary */}
            <aside className="lg:col-span-4">
              <div className="rounded-3xl bg-[#0B0B0B] p-7 text-white">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-[#D4AF37]">
                  Order Summary
                </h2>
                <div className="mt-6 space-y-3 border-b border-white/10 pb-6 text-sm">
                  <div className="flex justify-between text-white/70">
                    <span>Items</span>
                    <span className="tabular-nums">{count}</span>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Estimated Subtotal</span>
                    <span className="tabular-nums">
                      {hasUnpriced ? "To be confirmed" : `₹${subtotal}`}
                    </span>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Shipping</span>
                    <span>Calculated at checkout</span>
                  </div>
                </div>

                <p className="mt-5 text-xs leading-6 text-white/55">
                  Online checkout is launching shortly. Save your selection or
                  reach out to reserve a batch directly with Elite Bazaar.
                </p>

                <Link
                  href="/contact"
                  className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_12px_32px_-8px_rgba(212,175,55,0.9)]"
                >
                  Inquire / Reserve Order
                  <ArrowRight size={14} />
                </Link>

                <Link
                  href="/shop"
                  className="mt-3 block text-center text-xs text-white/60 transition hover:text-[#D4AF37]"
                >
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}

