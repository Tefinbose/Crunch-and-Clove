"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Truck,
} from "lucide-react";
import { useCart } from "@/components/store/CartProvider";

type CustomerOrderDetail = {
  id: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  total: number;
  customerName: string;
  customerPhone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  canCustomerCancel: boolean;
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
  payments: {
    id: string;
    provider: string;
    status: string;
    amount: number;
    transactionReference: string | null;
  }[];
  statusHistory: {
    id: string;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }[];
  coupon: { code: string; discount: number } | null;
};

export default function CustomerOrderDetailClient({
  orderId,
}: {
  orderId: string;
}) {
  const { authenticated, loading: cartLoading } = useCart();
  const [order, setOrder] = useState<CustomerOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    const res = await fetch(`/api/v1/customer/orders/${orderId}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setError(json.message ?? "Order not found");
      return;
    }
    setOrder(json.data.order);
  }, [orderId]);

  useEffect(() => {
    if (cartLoading) return;
    if (!authenticated) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    let active = true;
    fetch(`/api/v1/customer/orders/${orderId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message ?? "Order not found");
          return;
        }
        setOrder(json.data.order);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authenticated, cartLoading, orderId]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/customer/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by customer" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Could not cancel order.");
        return;
      }
      await loadOrder();
    } finally {
      setCancelling(false);
    }
  };

  if (cartLoading || loading) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-16 sm:px-8 lg:px-16">
        <div className="mx-auto max-w-[1000px] h-72 animate-pulse rounded-3xl bg-white" />
      </section>
    );
  }

  if (!authenticated) {
    return (
      <section className="min-h-[75vh] bg-[#0B0B0B] px-5 py-20 text-center text-white">
        <p className="text-sm text-white/70">Please sign in to inspect order details.</p>
        <Link
          href={`/account?tab=orders&next=${encodeURIComponent(`/account/orders/${orderId}`)}`}
          className="mt-5 inline-flex rounded-full bg-[#D4AF37] px-6 py-2.5 text-xs font-semibold text-black"
        >
          Sign In
        </Link>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-20 text-center">
        <p className="text-sm text-red-700">{error ?? "Order not found"}</p>
      </section>
    );
  }

  return (
    <section className="min-h-[75vh] bg-[#F7F5EF] px-5 py-14 text-[#0B0B0B] sm:px-8 lg:px-16">
      <div className="mx-auto max-w-[1000px] space-y-6">
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[2.5px] text-gray-500 hover:text-[#0B0B0B]"
        >
          <ArrowLeft size={14} /> All Orders
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0B0B0B]/10 pb-6">
          <div>
            <p className="font-mono text-xs text-[#A87C1D]">
              {order.orderNumber}
            </p>
            <h1 className="mt-1 font-heading text-3xl font-semibold tracking-tight">
              Order Details
            </h1>
            <p className="mt-1 text-xs text-gray-500">
              Placed on {new Date(order.createdAt).toLocaleString()} · Status:{" "}
              <strong>{order.status}</strong> ({order.fulfillmentStatus})
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/v1/customer/orders/${order.id}/invoice`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0B0B0B]/20 bg-white px-4 py-2 text-xs font-semibold text-[#0B0B0B] hover:border-[#D4AF37]"
            >
              <Download size={14} /> Download Invoice
            </a>
            {order.canCustomerCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 text-xs">
            <h2 className="font-heading text-lg font-semibold">Delivery Address</h2>
            <p className="mt-3 font-semibold">{order.customerName}</p>
            <p className="text-gray-600">{order.customerPhone}</p>
            <p className="mt-1 text-gray-600">
              {order.addressLine1}
              {order.addressLine2 ? `, ${order.addressLine2}` : ""}
            </p>
            <p className="text-gray-600">
              {order.city}, {order.state} — {order.postalCode}, {order.country}
            </p>
          </div>

          <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 text-xs">
            <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
              <Truck size={16} className="text-[#A87C1D]" /> Shipment &amp; Payment
            </h2>
            <div className="mt-3 space-y-1.5 text-gray-600">
              <p>
                Payment:{" "}
                <strong className="text-[#0B0B0B]">
                  {order.payments[0]?.provider ?? "COD"} (
                  {order.payments[0]?.status ?? "PENDING"})
                </strong>
              </p>
              <p>
                Courier: {order.courierName ?? "Pending assignment"}
              </p>
              <p>
                Tracking #: {order.trackingNumber ?? "Not available yet"}
              </p>
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 pt-1 font-semibold text-[#2E7D32] hover:underline"
                >
                  Open Carrier Tracking <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 text-xs">
          <h2 className="font-heading text-lg font-semibold">Items Ordered</h2>
          <div className="mt-4 divide-y divide-gray-100">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between py-3">
                <div>
                  <p className="font-medium text-[#0B0B0B]">{item.productName}</p>
                  <p className="text-gray-500">
                    {item.weightGrams} g · SKU: {item.sku} · Qty {item.quantity}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">₹{item.totalPrice}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5 border-t border-gray-100 pt-4 text-right">
            <p>Subtotal: ₹{order.subtotal}</p>
            {order.discountAmount > 0 && (
              <p className="text-[#2E7D32]">
                Discount{order.coupon ? ` (${order.coupon.code})` : ""}: -₹
                {order.discountAmount}
              </p>
            )}
            <p>Shipping: ₹{order.shippingAmount}</p>
            {order.taxAmount > 0 && <p>Tax: ₹{order.taxAmount}</p>}
            <p className="text-base font-semibold text-[#0B0B0B]">
              Total: ₹{order.total}
            </p>
          </div>
        </div>

        <div className="rounded-3xl border border-[#0B0B0B]/10 bg-white p-6 text-xs">
          <h2 className="font-heading text-lg font-semibold">Order Timeline</h2>
          <ul className="mt-4 space-y-2.5">
            {order.statusHistory.map((h) => (
              <li key={h.id} className="flex items-start justify-between gap-4">
                <div>
                  <span className="font-semibold text-[#0B0B0B]">
                    {h.toStatus}
                  </span>
                  {h.note && <p className="text-gray-500">{h.note}</p>}
                </div>
                <span className="shrink-0 tabular-nums text-gray-400">
                  {new Date(h.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

