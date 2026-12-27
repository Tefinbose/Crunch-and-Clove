"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Package } from "lucide-react";

type ReceiptOrder = {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  customerName: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  payments: { provider: string; status: string }[];
  items: {
    id: string;
    productName: string;
    weightGrams: number;
    quantity: number;
    totalPrice: number;
  }[];
};

export default function CheckoutSuccessClient() {
  const searchParams = useSearchParams();
  const orderNumber = searchParams.get("orderNumber") ?? "";
  const token = searchParams.get("token") ?? "";

  const [order, setOrder] = useState<ReceiptOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(orderNumber));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderNumber) return;
    let active = true;
    const params = new URLSearchParams({ orderNumber });
    if (token) params.set("token", token);

    fetch(`/api/v1/checkout/receipt?${params.toString()}`, {
      cache: "no-store",
    })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message ?? "Order confirmation could not be verified.");
          return;
        }
        setOrder(json.data.order);
      })
      .catch(() => {
        if (active) setError("Network error loading order confirmation.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderNumber, token]);

  return (
    <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16">
      <div className="mx-auto max-w-2xl rounded-3xl border border-[#D4AF37]/30 bg-white/[0.03] p-8 sm:p-10">
        {loading ? (
          <div className="h-56 animate-pulse rounded-2xl bg-white/5" />
        ) : error || !order ? (
          <div className="text-center">
            <Package size={32} className="mx-auto text-[#D4AF37]" />
            <h1 className="mt-4 font-heading text-3xl font-semibold">
              Order Received
            </h1>
            <p className="mt-2 text-sm text-white/60">
              {error ??
                "Your order reference was recorded. Check your account orders page for status."}
            </p>
            <Link
              href="/account?tab=orders"
              className="mt-6 inline-flex rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-black"
            >
              Go to Account Orders
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 text-emerald-400">
              <CheckCircle2 size={28} />
              <div>
                <p className="text-[10px] uppercase tracking-[3px] text-[#D4AF37]">
                  Order Confirmed
                </p>
                <h1 className="font-heading text-3xl font-semibold text-white">
                  Thank you, {order.customerName}
                </h1>
              </div>
            </div>

            <div className="mt-6 grid gap-3 rounded-2xl border border-white/10 bg-black/40 p-5 text-xs sm:grid-cols-3">
              <div>
                <span className="text-white/45">Order Number</span>
                <p className="mt-1 font-mono font-semibold text-[#D4AF37]">
                  {order.orderNumber}
                </p>
              </div>
              <div>
                <span className="text-white/45">Payment Method</span>
                <p className="mt-1 font-semibold">
                  {order.payments[0]?.provider ?? "COD"} (
                  {order.payments[0]?.status ?? "PENDING"})
                </p>
              </div>
              <div>
                <span className="text-white/45">Total Payable</span>
                <p className="mt-1 font-semibold tabular-nums text-[#D4AF37]">
                  ₹{order.total}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-white/10 pt-5 text-xs">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between text-white/80"
                >
                  <span>
                    {item.productName} ({item.weightGrams} g) &times;{" "}
                    {item.quantity}
                  </span>
                  <span className="tabular-nums font-medium">
                    ₹{item.totalPrice}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/account/orders"
                className="inline-flex items-center gap-2 rounded-full bg-[#D4AF37] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-black"
              >
                Track Orders <ArrowRight size={14} />
              </Link>
              <Link
                href="/shop"
                className="inline-flex items-center rounded-full border border-white/15 px-6 py-3 text-xs font-medium text-white/80 hover:border-[#D4AF37]"
              >
                Continue Shopping
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

