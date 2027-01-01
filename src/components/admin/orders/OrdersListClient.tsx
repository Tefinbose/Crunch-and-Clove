"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  ShoppingBag,
} from "lucide-react";

type AdminOrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  status: string;
  fulfillmentStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  itemCount: number;
  createdAt: string;
};

export default function OrdersListClient() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "";

  const [items, setItems] = useState<AdminOrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialStatus);
  const [fulfillmentStatus, setFulfillmentStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) params.set("q", search.trim());
    if (status) params.set("status", status);
    if (fulfillmentStatus) params.set("fulfillmentStatus", fulfillmentStatus);
    if (paymentStatus) params.set("paymentStatus", paymentStatus);

    fetch(`/api/v1/admin/orders?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success) return;
        setItems(json.data.items ?? []);
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, status, fulfillmentStatus, paymentStatus]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
          Orders
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Confirm customer orders, manage fulfillment stages, assign courier
          tracking, and download invoices.
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3 py-2 lg:col-span-2">
          <Search size={15} className="shrink-0 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search order #, customer name, email, or phone..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="">All Order Statuses</option>
          {[
            "PENDING",
            "CONFIRMED",
            "PROCESSING",
            "PACKED",
            "SHIPPED",
            "DELIVERED",
            "CANCELLED",
            "RETURN_REQUESTED",
            "RETURNED",
          ].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={fulfillmentStatus}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setFulfillmentStatus(e.target.value);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="">All Fulfillment</option>
          {[
            "UNFULFILLED",
            "PACKED",
            "SHIPPED",
            "DELIVERED",
            "RETURN_REQUESTED",
            "RETURNED",
            "CANCELLED",
          ].map((fs) => (
            <option key={fs} value={fs}>
              {fs}
            </option>
          ))}
        </select>

        <select
          value={paymentStatus}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setPaymentStatus(e.target.value);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="">All Payment Statuses</option>
          {[
            "PENDING",
            "PAID",
            "FAILED",
            "REFUNDED",
            "PARTIALLY_REFUNDED",
          ].map((ps) => (
            <option key={ps} value={ps}>
              {ps}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-stone-100"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No orders found
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Customer orders will appear here as soon as checkout submissions
              arrive.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-stone-100 md:hidden">
              {items.map((o) => (
                <div key={o.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono text-sm font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="mt-0.5 text-xs font-medium text-stone-700">
                        {o.customerName} · {o.customerPhone}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        o.status === "DELIVERED"
                          ? "bg-emerald-50 text-[#2E7D32]"
                          : o.status === "CANCELLED" || o.status === "RETURNED"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums text-[#1C1917]">
                        ₹{o.total.toLocaleString("en-IN")}
                      </span>
                      <span className="text-stone-500">
                        {o.paymentMethod} ({o.paymentStatus})
                      </span>
                    </div>
                    <Link
                      href={`/admin/orders/${o.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-medium text-stone-700 hover:border-[#D4AF37]"
                    >
                      <Eye size={12} /> Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Order #</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium">Fulfillment</th>
                  <th className="px-4 py-3 font-medium">Order Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F7F5EF]/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="font-mono font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="text-[10px] text-stone-400">
                        {o.itemCount} item(s)
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1C1917]">
                        {o.customerName}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {o.customerPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-[#1C1917]">
                      ₹{o.total.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#1C1917]">
                        {o.paymentMethod}
                      </span>
                      <span
                        className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${o.paymentStatus === "PAID"
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : o.paymentStatus === "FAILED"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {o.fulfillmentStatus}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${o.status === "DELIVERED"
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : o.status === "CANCELLED" || o.status === "RETURNED"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-medium text-stone-700 hover:border-[#D4AF37]"
                      >
                        <Eye size={12} /> Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => {
            setLoading(true);
            setPage((p) => Math.max(1, p - 1));
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-white disabled:opacity-40"
        >
          <ChevronLeft size={14} />
        </button>
        <span className="text-xs tabular-nums text-stone-600">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => {
            setLoading(true);
            setPage((p) => p + 1);
          }}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2D8] bg-white disabled:opacity-40"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

