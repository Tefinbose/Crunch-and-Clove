"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Download,
  Printer,
  Save,
  Truck,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type AdminOrderDetail = {
  id: string;
  orderNumber: string;
  userId: string | null;
  status: string;
  fulfillmentStatus: string;
  allowedNextStatuses: string[];
  subtotal: number;
  shippingAmount: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  customerName: string;
  customerEmail: string | null;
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
  notes: string | null;
  internalNotes: string | null;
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
    refundedAmount: number;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    transactionReference: string | null;
    createdAt: string;
  }[];
  statusHistory: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }[];
  coupon: {
    code: string;
    discount: number;
  } | null;
};

export default function OrderDetailClient({ orderId }: { orderId: string }) {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState("");
  const [statusNote, setStatusNote] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [courierName, setCourierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [savingShipment, setSavingShipment] = useState(false);

  const [internalNotes, setInternalNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const hydrate = useCallback((o: AdminOrderDetail) => {
    setOrder(o);
    setNextStatus(o.allowedNextStatuses[0] ?? "");
    setCourierName(o.courierName ?? "");
    setTrackingNumber(o.trackingNumber ?? "");
    setTrackingUrl(o.trackingUrl ?? "");
    setInternalNotes(o.internalNotes ?? "");
  }, []);

  const reload = useCallback(async () => {
    const res = await fetch(`/api/v1/admin/orders/${orderId}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      hydrate(json.data.order);
    }
  }, [orderId, hydrate]);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/admin/orders/${orderId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message ?? "Order not found");
          return;
        }
        hydrate(json.data.order);
      })
      .catch(() => {
        if (active) setError("Network error loading order");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, hydrate]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !nextStatus) return;

    if (nextStatus === "CANCELLED" || nextStatus === "RETURNED") {
      const ok = await confirm({
        title: `Mark order ${order.orderNumber} as ${nextStatus}?`,
        description:
          "Inventory quantities for ordered items will be restored atomically.",
        confirmLabel: `Confirm ${nextStatus}`,
        tone: "danger",
      });
      if (!ok) return;
    }

    setUpdatingStatus(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, note: statusNote || null }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Transition blocked",
          description: json.message,
        });
        return;
      }
      setStatusNote("");
      pushToast({ type: "success", title: `Order updated to ${nextStatus}` });
      await reload();
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleShipmentSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingShipment(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${order.id}/shipment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courierName,
          trackingNumber,
          trackingUrl: trackingUrl || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Shipment update failed",
          description:
            json.error?.details?.[0]?.message ?? json.message,
        });
        return;
      }
      pushToast({ type: "success", title: "Shipment details saved" });
      await reload();
    } finally {
      setSavingShipment(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!order) return;
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/v1/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ internalNotes }),
      });
      if (res.ok) {
        pushToast({ type: "success", title: "Internal notes saved" });
        await reload();
      }
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-56 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-64 animate-pulse rounded-2xl border border-[#E7E2D8] bg-white" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? "Order not found"}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-[#1C1917]"
          >
            <ArrowLeft size={14} /> Back to Orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-semibold text-[#1C1917]">
              {order.orderNumber}
            </h1>
            <span className="rounded-full bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-800">
              {order.status}
            </span>
            <span className="rounded-full bg-stone-100 px-3 py-0.5 text-xs font-medium text-stone-600">
              Fulfillment: {order.fulfillmentStatus}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Placed {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/v1/admin/orders/${order.id}/invoice`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#D4AF37]"
          >
            <Download size={14} /> Invoice
          </a>
          <a
            href={`/api/v1/admin/orders/${order.id}/invoice?type=packing-slip&inline=true`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] hover:border-[#D4AF37]"
          >
            <Printer size={14} /> Packing Slip
          </a>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Items, Totals, Timeline */}
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Order Line Items
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-stone-100 text-stone-400">
                    <th className="pb-2 font-medium">Product</th>
                    <th className="pb-2 font-medium">SKU</th>
                    <th className="pb-2 text-right font-medium">Unit Price</th>
                    <th className="pb-2 text-right font-medium">Qty</th>
                    <th className="pb-2 text-right font-medium">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-medium text-[#1C1917]">
                        {item.productName} ({item.weightGrams} g)
                      </td>
                      <td className="py-3 font-mono text-[11px] text-stone-500">
                        {item.sku}
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        ₹{item.unitPrice}
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        {item.quantity}
                      </td>
                      <td className="py-3 text-right font-semibold tabular-nums">
                        ₹{item.totalPrice}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 ml-auto max-w-xs space-y-1.5 border-t border-stone-100 pt-4 text-right">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{order.subtotal}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#2E7D32]">
                  <span>
                    Discount{order.coupon ? ` (${order.coupon.code})` : ""}
                  </span>
                  <span className="tabular-nums">-₹{order.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Shipping</span>
                <span className="tabular-nums">₹{order.shippingAmount}</span>
              </div>
              {order.taxAmount > 0 && (
                <div className="flex justify-between text-stone-600">
                  <span>Tax</span>
                  <span className="tabular-nums">₹{order.taxAmount}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-stone-100 pt-2 text-sm font-semibold text-[#1C1917]">
                <span>Total</span>
                <span className="tabular-nums">₹{order.total}</span>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Payment Records
            </h2>
            <div className="mt-3 space-y-2">
              {order.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 bg-[#F7F5EF] p-3"
                >
                  <div>
                    <span className="font-semibold text-[#1C1917]">
                      {p.provider}
                    </span>
                    <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold">
                      {p.status}
                    </span>
                    {p.transactionReference && (
                      <p className="mt-0.5 font-mono text-[10px] text-stone-500">
                        Ref: {p.transactionReference}
                      </p>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <p className="font-semibold">₹{p.amount}</p>
                    {p.refundedAmount > 0 && (
                      <p className="text-[10px] text-red-600">
                        Refunded: ₹{p.refundedAmount}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Order Timeline
            </h2>
            <ul className="mt-4 space-y-3">
              {order.statusHistory.map((h) => (
                <li
                  key={h.id}
                  className="flex items-start justify-between gap-4 border-l-2 border-[#D4AF37] pl-3"
                >
                  <div>
                    <p className="font-semibold text-[#1C1917]">
                      {h.fromStatus ? `${h.fromStatus} -> ${h.toStatus}` : h.toStatus}
                    </p>
                    {h.note && <p className="text-stone-500">{h.note}</p>}
                  </div>
                  <span className="shrink-0 tabular-nums text-stone-400">
                    {new Date(h.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Right: Customer, Transition, Shipment, Notes */}
        <div className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-5 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Customer &amp; Delivery Address
            </h2>
            <p className="mt-3 font-semibold text-[#1C1917]">
              {order.customerName}
            </p>
            <p className="text-stone-600">{order.customerPhone}</p>
            {order.customerEmail && (
              <p className="text-stone-500">{order.customerEmail}</p>
            )}
            <p className="mt-2 leading-5 text-stone-600">
              {order.addressLine1}
              {order.addressLine2 ? `, ${order.addressLine2}` : ""}
              <br />
              {order.city}, {order.state} — {order.postalCode}, {order.country}
            </p>
            {order.notes && (
              <p className="mt-3 rounded-lg bg-[#F7F5EF] p-2.5 text-stone-600">
                Customer note: {order.notes}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-5 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Update Order Status
            </h2>
            {order.allowedNextStatuses.length === 0 ? (
              <p className="mt-3 text-stone-500">
                Order is in terminal state ({order.status}). No further status
                transitions allowed.
              </p>
            ) : (
              <form onSubmit={handleStatusUpdate} className="mt-3 space-y-3">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
                >
                  {order.allowedNextStatuses.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional status note..."
                  className="w-full rounded-xl border border-stone-200 px-3 py-2"
                />
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="w-full rounded-xl bg-[#1C1917] py-2 font-semibold text-[#D4AF37] disabled:opacity-50"
                >
                  {updatingStatus ? "Updating..." : "Update Status"}
                </button>
              </form>
            )}
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-5 text-xs">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <Truck size={15} className="text-[#8B6914]" /> Shipment Tracking
            </h2>
            <form onSubmit={handleShipmentSave} className="mt-3 space-y-3">
              <input
                required
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="Courier Name (e.g., BlueDart)"
                className="w-full rounded-xl border border-stone-200 px-3 py-2"
              />
              <input
                required
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Tracking Number"
                className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono"
              />
              <input
                type="url"
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
                placeholder="https://tracking.example.com/..."
                className="w-full rounded-xl border border-stone-200 px-3 py-2"
              />
              <button
                type="submit"
                disabled={savingShipment}
                className="w-full rounded-xl border border-[#1C1917] py-2 font-semibold text-[#1C1917] hover:bg-[#1C1917] hover:text-[#D4AF37] disabled:opacity-50"
              >
                {savingShipment ? "Saving..." : "Save Shipment Details"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-5 text-xs">
            <h2 className="text-sm font-semibold text-[#1C1917]">
              Internal Admin Notes
            </h2>
            <textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Private operational notes..."
              className="mt-3 w-full rounded-xl border border-stone-200 p-3"
            />
            <button
              type="button"
              disabled={savingNotes}
              onClick={handleSaveNotes}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 font-medium text-stone-700 hover:border-[#D4AF37]"
            >
              <Save size={12} /> {savingNotes ? "Saving..." : "Save Notes"}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

