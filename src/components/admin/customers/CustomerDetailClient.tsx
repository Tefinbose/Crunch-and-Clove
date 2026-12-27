"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Heart,
  MapPin,
  ShoppingBag,
  UserCheck,
  UserX,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type CustomerDetail = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string | null;
  addresses: {
    id: string;
    fullName: string;
    phone: string;
    addressLine1: string;
    addressLine2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    isDefault: boolean;
  }[];
  orders: {
    id: string;
    orderNumber: string;
    status: string;
    fulfillmentStatus: string;
    total: number;
    itemCount: number;
    createdAt: string;
  }[];
  wishlistItems: {
    id: string;
    createdAt: string;
    product: { id: string; name: string; slug: string; status: string };
  }[];
};

export default function CustomerDetailClient({
  customerId,
}: {
  customerId: string;
}) {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/admin/customers/${customerId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, json: await res.json() }))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.success) {
          setError(json.message ?? "Customer not found");
          return;
        }
        setCustomer(json.data.customer);
      })
      .catch(() => {
        if (active) setError("Network error loading customer");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customerId]);

  const handleToggleStatus = async () => {
    if (!customer) return;
    const nextActive = !customer.isActive;
    const ok = await confirm({
      title: `${nextActive ? "Activate" : "Deactivate"} ${customer.email}?`,
      description: nextActive
        ? "This customer will regain account access."
        : "This customer's active sessions will be ended immediately.",
      confirmLabel: nextActive ? "Activate" : "Deactivate",
      tone: nextActive ? "default" : "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/v1/admin/customers/${customer.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Failed", description: json.message });
      return;
    }
    setCustomer((prev) => (prev ? { ...prev, isActive: nextActive } : prev));
    pushToast({
      type: "success",
      title: nextActive ? "Account activated" : "Account deactivated",
    });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-48 animate-pulse rounded-xl bg-stone-200" />
        <div className="h-56 animate-pulse rounded-2xl border border-[#E7E2D8] bg-white" />
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error ?? "Customer not found"}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/customers"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 hover:text-[#1C1917]"
          >
            <ArrowLeft size={14} /> Back to Customers
          </Link>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
              {customer.name ?? "Customer"}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                customer.isActive
                  ? "bg-emerald-50 text-[#2E7D32]"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {customer.isActive ? "Active" : "Deactivated"}
            </span>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            {customer.email} · Joined{" "}
            {new Date(customer.createdAt).toLocaleDateString()}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleStatus}
          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
            customer.isActive
              ? "border-red-200 bg-white text-red-700 hover:bg-red-50"
              : "border-emerald-200 bg-[#2E7D32] text-white"
          }`}
        >
          {customer.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
          {customer.isActive ? "Deactivate Account" : "Activate Account"}
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
          <p className="text-xs text-stone-500">Total Orders</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
            {customer.totalOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
          <p className="text-xs text-stone-500">Total Spent</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
            ₹{customer.totalSpent.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
          <p className="text-xs text-stone-500">Saved Addresses</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
            {customer.addresses.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
          <p className="text-xs text-stone-500">Wishlist Items</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
            {customer.wishlistItems.length}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Orders + Wishlist */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <ShoppingBag size={15} className="text-[#8B6914]" /> Order History
            </h2>
            {customer.orders.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No orders placed yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-400">
                      <th className="pb-2 font-medium">Order</th>
                      <th className="pb-2 font-medium">Status</th>
                      <th className="pb-2 text-right font-medium">Total</th>
                      <th className="pb-2 text-right font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {customer.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-2.5 font-mono font-medium text-[#1C1917]">
                          {o.orderNumber}
                        </td>
                        <td className="py-2.5 text-stone-600">{o.status}</td>
                        <td className="py-2.5 text-right tabular-nums font-medium">
                          ₹{o.total.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-stone-500">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <Heart size={15} className="text-[#8B6914]" /> Saved Wishlist
            </h2>
            {customer.wishlistItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">
                No products saved in wishlist.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-stone-100 text-xs">
                {customer.wishlistItems.map((w) => (
                  <li
                    key={w.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <Link
                      href={`/admin/products/${w.product.id}/edit`}
                      className="font-medium text-[#1C1917] hover:text-[#8B6914]"
                    >
                      {w.product.name}
                    </Link>
                    <span className="text-[11px] text-stone-400">
                      {w.product.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-5">
          <section className="rounded-2xl border border-[#E7E2D8] bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <MapPin size={15} className="text-[#8B6914]" /> Saved Addresses
            </h2>
            {customer.addresses.length === 0 ? (
              <p className="py-8 text-center text-xs text-stone-500">
                No delivery addresses saved yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                {customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="rounded-xl border border-stone-200 p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1C1917]">
                        {addr.fullName}
                      </span>
                      {addr.isDefault && (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#8B6914]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-stone-600">{addr.phone}</p>
                    <p className="mt-1 text-stone-600">
                      {addr.addressLine1}
                      {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
                      {addr.landmark ? ` (${addr.landmark})` : ""}
                    </p>
                    <p className="text-stone-600">
                      {addr.city}, {addr.state} — {addr.postalCode},{" "}
                      {addr.country}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

