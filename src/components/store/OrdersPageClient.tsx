"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  Package,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

type CustomerOrder = {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  paymentMethod?: string;
  paymentStatus?: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  canCancel?: boolean;
  total: number;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    sku: string;
    weightGrams: number;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
};

export default function OrdersPageClient() {
  const { authenticated, loading: cartLoading } = useCart();
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const res = await fetch("/api/v1/customer/orders", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json?.success) setOrders(json.data.orders ?? []);
    }
  }, []);

  useEffect(() => {
    if (cartLoading) return;
    if (!authenticated) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    let active = true;
    fetch("/api/v1/customer/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.success) {
          setOrders(json.data.orders ?? []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, cartLoading]);

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/v1/customer/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by customer from account" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback(json.message ?? "Could not cancel order.");
        return;
      }
      await reload();
    } finally {
      setBusyId(null);
    }
  };

  if (cartLoading || loading) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1100px] space-y-4">
          <div className="h-10 w-56 animate-pulse rounded-xl bg-white" />
          <div className="h-44 animate-pulse rounded-3xl bg-white" />
        </div>
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-20 text-white sm:px-8 lg:px-16">
        <div className="mx-auto max-w-lg rounded-3xl border border-[#D4AF37]/25 bg-white/[0.03] p-8 text-center">
          <Package size={30} className="mx-auto text-[#D4AF37]" />
          <h1 className="mt-4 font-heading text-3xl font-semibold">
            Sign in to View Your Orders
          </h1>
          <p className="mt-2 text-sm text-white/60">
            Access your Crunch &amp; Clove order history and tracking details.
          </p>
          <Link
            href="/account?tab=orders&next=%2Faccount%2Forders"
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
      <div className="mx-auto max-w-[1100px]">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-gray-500 hover:text-[#0B0B0B]"
        >
          <ArrowLeft size={14} /> Back to Account
        </Link>

        <h1 className="mt-4 font-heading text-4xl font-semibold tracking-tight">
          Order History
        </h1>

        {feedback && (
          <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {feedback}
          </p>
        )}

        {orders.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-[#0B0B0B]/10 bg-white px-6 py-16 text-center">
            <Package size={28} className="mx-auto text-gray-300" />
            <h2 className="mt-4 font-heading text-2xl font-semibold">
              No orders placed yet
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Your completed Crunch &amp; Clove orders will appear here.
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex rounded-full bg-[#0B0B0B] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              Shop Cashews
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4 text-xs">
                  <div>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="font-mono text-sm font-semibold text-[#0B0B0B] hover:text-[#A87C1D]"
                    >
                      {order.orderNumber}
                    </Link>
                    <span className="ml-3 text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-stone-100 px-3 py-1 font-medium text-stone-700">
                      {order.status}
                    </span>
                    <span className="rounded-full bg-amber-50 px-3 py-1 font-medium text-[#8B6914]">
                      {order.paymentMethod ?? "COD"}: {order.paymentStatus ?? "PENDING"}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-[#0B0B0B]">
                      ₹{order.total}
                    </span>
                  </div>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-gray-600">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between"
                    >
                      <span>
                        {item.productName} ({item.weightGrams} g) &times;{" "}
                        {item.quantity}
                      </span>
                      <span className="tabular-nums font-medium text-[#0B0B0B]">
                        ₹{item.totalPrice}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#0B0B0B] hover:text-[#A87C1D]"
                    >
                      View Details <ArrowRight size={13} />
                    </Link>
                    <a
                      href={`/api/v1/customer/orders/${order.id}/invoice`}
                      className="inline-flex items-center gap-1 text-gray-600 hover:text-[#0B0B0B]"
                    >
                      <Download size={13} /> Invoice
                    </a>
                    {order.trackingUrl && (
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#2E7D32] hover:underline"
                      >
                        Track Shipment <ExternalLink size={12} />
                      </a>
                    )}
                  </div>

                  {order.canCancel && (
                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleCancel(order.id)}
                      className="rounded-full border border-red-200 px-3.5 py-1.5 text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {busyId === order.id ? "Cancelling..." : "Cancel Order"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
