"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

type AppliedCouponState = {
  code: string;
  description: string | null;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  freeShipping: boolean;
  discountAmount: number;
  estimatedTotalAfterDiscount: number;
};

export default function CartPage() {
  const {
    items,
    count,
    subtotal,
    hasUnavailable,
    warnings,
    authenticated,
    loading,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCouponState | null>(
    null,
  );
  const [qtyFeedback, setQtyFeedback] = useState<string | null>(null);

  const hasUnpriced = items.some((i) => i.price === null || i.price <= 0);

  const validateAndApplyCoupon = async (codeToCheck: string) => {
    const trimmed = codeToCheck.trim().toUpperCase();
    if (!trimmed) return;
    setCouponBusy(true);
    setCouponError(null);
    try {
      const res = await fetch("/api/v1/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: trimmed,
          items: items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setAppliedCoupon(null);
        setCouponError(json.message ?? "Coupon cannot be applied.");
        return;
      }
      setAppliedCoupon({
        code: json.data.coupon.code,
        description: json.data.coupon.description,
        type: json.data.coupon.type,
        value: json.data.coupon.value,
        freeShipping: Boolean(json.data.coupon.freeShipping),
        discountAmount: json.data.discountAmount,
        estimatedTotalAfterDiscount: json.data.estimatedTotalAfterDiscount,
      });
    } catch {
      setCouponError("Unable to validate coupon right now.");
    } finally {
      setCouponBusy(false);
    }
  };

  const handleQtyChange = async (skuOrId: string, nextQty: number) => {
    setQtyFeedback(null);
    const res = await updateQuantity(skuOrId, nextQty);
    if (!res.ok && res.error) {
      setQtyFeedback(res.error);
    } else if (appliedCoupon) {
      // Clear stale discount until revalidated cleanly against new subtotal
      setAppliedCoupon(null);
    }
  };

  const handleRemove = async (skuOrId: string) => {
    setQtyFeedback(null);
    await removeItem(skuOrId);
    if (appliedCoupon) setAppliedCoupon(null);
  };

  const finalEstimated = appliedCoupon
    ? appliedCoupon.estimatedTotalAfterDiscount
    : subtotal;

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
              onClick={async () => {
                await clearCart();
                setAppliedCoupon(null);
              }}
              className="text-xs uppercase tracking-wider text-gray-500 transition hover:text-[#0B0B0B]"
            >
              Clear Bag
            </button>
          )}
        </div>

        {(warnings.length > 0 || qtyFeedback) && (
          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-700" />
              <div className="space-y-1">
                {qtyFeedback && <p className="font-medium">{qtyFeedback}</p>}
                {warnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="mt-10 space-y-4">
            <div className="h-28 animate-pulse rounded-3xl bg-white" />
            <div className="h-28 animate-pulse rounded-3xl bg-white" />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-20 text-center">
            <h2 className="font-heading text-3xl font-semibold tracking-tight">
              Your bag is empty
            </h2>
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
              {items.map((item) => {
                const unavailable = item.isAvailable === false;
                const key = item.id ?? item.sku;
                const atStockLimit =
                  typeof item.stock === "number" && item.quantity >= item.stock;
                return (
                  <div
                    key={key}
                    className={`flex flex-col gap-5 rounded-3xl border bg-white p-5 sm:flex-row sm:items-center ${
                      unavailable
                        ? "border-red-200 bg-red-50/30"
                        : "border-[#0B0B0B]/10"
                    }`}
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
                      <p className="mt-2 font-body text-xs font-semibold tabular-nums text-[#0B0B0B]">
                        {item.price !== null && item.price > 0
                          ? `₹${item.price * item.quantity}`
                          : "Unavailable"}
                      </p>
                      {unavailable && item.unavailableReason && (
                        <p className="mt-1.5 text-[11px] font-medium text-red-600">
                          {item.unavailableReason}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center rounded-full border border-gray-200 px-2 py-1">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => handleQtyChange(key, item.quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 hover:text-[#0B0B0B]"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-8 text-center text-sm font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={unavailable || atStockLimit}
                          onClick={() => handleQtyChange(key, item.quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-600 hover:text-[#0B0B0B] disabled:opacity-35"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => handleRemove(key)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-[#0B0B0B]"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary & Coupon Validation */}
            <aside className="lg:col-span-4">
              <div className="rounded-3xl bg-[#0B0B0B] p-7 text-white">
                <h2 className="font-heading text-2xl font-semibold tracking-tight text-[#D4AF37]">
                  Order Summary
                </h2>

                {/* Coupon Box */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    validateAndApplyCoupon(couponInput);
                  }}
                  className="mt-5"
                >
                  <label className="block text-[10px] uppercase tracking-[2.5px] text-white/50">
                    Promotional Code
                  </label>
                  <div className="mt-2 flex gap-2">
                    <div className="flex flex-1 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 focus-within:border-[#D4AF37]">
                      <Tag size={14} className="shrink-0 text-[#D4AF37]" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) =>
                          setCouponInput(e.target.value.toUpperCase())
                        }
                        placeholder="Enter code"
                        className="w-full bg-transparent text-xs uppercase text-white placeholder:normal-case placeholder:text-white/35 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={couponBusy || !couponInput.trim()}
                      className="rounded-full border border-[#D4AF37]/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-black disabled:opacity-40"
                    >
                      {couponBusy ? "..." : "Apply"}
                    </button>
                  </div>

                  {couponError && (
                    <p className="mt-2 text-xs text-red-400">{couponError}</p>
                  )}

                  {appliedCoupon && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} />
                        <strong>{appliedCoupon.code}</strong> applied
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput("");
                        }}
                        aria-label="Remove coupon"
                        className="text-white/60 hover:text-white"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </form>

                <div className="mt-6 space-y-3 border-b border-white/10 pb-6 text-sm">
                  <div className="flex justify-between text-white/70">
                    <span>Items</span>
                    <span className="tabular-nums">{count}</span>
                  </div>
                  <div className="flex justify-between text-white/70">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {hasUnpriced && subtotal === 0
                        ? "To be confirmed"
                        : `₹${subtotal}`}
                    </span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span className="tabular-nums">
                        -₹{appliedCoupon.discountAmount}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-white/70">
                    <span>Shipping</span>
                    <span>
                      {appliedCoupon?.freeShipping
                        ? "Free Shipping"
                        : "Calculated at checkout"}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-3 font-semibold text-[#D4AF37]">
                    <span>Estimated Total</span>
                    <span className="tabular-nums">₹{finalEstimated}</span>
                  </div>
                </div>

                {!authenticated && (
                  <p className="mt-4 text-xs leading-5 text-white/60">
                    <Link href="/account?next=%2Fcart" className="text-[#D4AF37] underline">
                      Sign in
                    </Link>{" "}
                    to save this bag across devices and sync your delivery addresses.
                  </p>
                )}

                {hasUnavailable && (
                  <p className="mt-3 text-xs text-red-400">
                    Remove or adjust unavailable items before checking out.
                  </p>
                )}

                {hasUnavailable || subtotal <= 0 ? (
                  <button
                    type="button"
                    disabled
                    className="mt-6 flex min-h-[48px] w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-white/10 py-3.5 text-xs font-semibold uppercase tracking-[2px] text-white/40"
                  >
                    Proceed to Checkout
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <Link
                    href={
                      appliedCoupon
                        ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                        : "/checkout"
                    }
                    className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] py-3.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_12px_32px_-8px_rgba(212,175,55,0.9)]"
                  >
                    Proceed to Checkout
                    <ArrowRight size={14} />
                  </Link>
                )}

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
