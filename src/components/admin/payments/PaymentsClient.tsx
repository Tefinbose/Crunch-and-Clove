"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  RotateCcw,
  Search,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type AdminPaymentRow = {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  customerName: string;
  customerEmail: string | null;
  provider: string;
  status: string;
  amount: number;
  refundedAmount: number;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  transactionReference: string | null;
  refundReference: string | null;
  failureReason: string | null;
  createdAt: string;
};

type PaymentSummary = {
  paidAmount: number;
  pendingAmount: number;
  refundedAmount: number;
  failedCount: number;
};

export default function PaymentsClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [items, setItems] = useState<AdminPaymentRow[]>([]);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [provider, setProvider] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const reload = useCallback(async () => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) params.set("q", search.trim());
    if (status) params.set("status", status);
    if (provider) params.set("provider", provider);

    const res = await fetch(`/api/v1/admin/payments?${params.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setItems(json.data.items ?? []);
      setSummary(json.data.summary ?? null);
      setRazorpayConfigured(Boolean(json.data.razorpayConfigured));
      setTotalPages(json.meta?.totalPages ?? 1);
    }
  }, [page, search, status, provider]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search.trim()) params.set("q", search.trim());
    if (status) params.set("status", status);
    if (provider) params.set("provider", provider);

    fetch(`/api/v1/admin/payments?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success) return;
        setItems(json.data.items ?? []);
        setSummary(json.data.summary ?? null);
        setRazorpayConfigured(Boolean(json.data.razorpayConfigured));
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, search, status, provider]);

  const handleMarkCodPaid = async (p: AdminPaymentRow) => {
    const ok = await confirm({
      title: `Confirm COD payment received for ${p.orderNumber}?`,
      description: `Marks payment of ₹${p.amount} as PAID without altering order fulfillment status.`,
      confirmLabel: "Mark Collected",
    });
    if (!ok) return;

    const res = await fetch(`/api/v1/admin/payments/${p.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_cod_paid" }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Failed", description: json.message });
      return;
    }
    pushToast({ type: "success", title: "COD payment recorded as PAID" });
    await reload();
  };

  const handleRefund = async (p: AdminPaymentRow) => {
    if (!razorpayConfigured) {
      pushToast({
        type: "info",
        title: "Razorpay gateway not configured",
        description:
          "Configure RAZORPAY_* environment variables to process online refunds.",
      });
      return;
    }

    const ok = await confirm({
      title: `Refund ₹${p.amount - p.refundedAmount} for ${p.orderNumber}?`,
      description: "Issues a full remaining gateway refund via Razorpay.",
      confirmLabel: "Process Refund",
      tone: "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/v1/admin/payments/${p.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "refund" }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Refund failed", description: json.message });
      return;
    }
    pushToast({ type: "success", title: "Refund processed" });
    await reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Payments
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Audit COD collections, Razorpay transaction references, and payment
            refund states.
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            razorpayConfigured
              ? "bg-emerald-50 text-[#2E7D32]"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          Razorpay: {razorpayConfigured ? "Configured" : "Not Configured (COD Active)"}
        </span>
      </div>

      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <p className="text-xs text-stone-500">Collected / Net Paid</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#2E7D32]">
              ₹{summary.paidAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <p className="text-xs text-stone-500">Pending Collection</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
              ₹{summary.pendingAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <p className="text-xs text-stone-500">Total Refunded</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
              ₹{summary.refundedAmount.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <p className="text-xs text-stone-500">Failed Attempts</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-red-700">
              {summary.failedCount}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-4">
        <div className="flex items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3 py-2 sm:col-span-2">
          <Search size={15} className="shrink-0 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search order #, customer, or reference..."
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
          <option value="">All Statuses</option>
          {["PAID", "PENDING", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"].map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ),
          )}
        </select>

        <select
          value={provider}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setProvider(e.target.value);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="">All Methods</option>
          <option value="COD">Cash on Delivery</option>
          <option value="RAZORPAY">Razorpay</option>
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
            <CreditCard size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No payment transactions recorded
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-stone-100 md:hidden">
              {items.map((p) => (
                <div key={p.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/admin/orders/${p.orderId}`}
                        className="font-mono text-sm font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {p.orderNumber}
                      </Link>
                      <p className="mt-0.5 text-xs text-stone-600">
                        {p.customerName} · {p.provider}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        p.status === "PAID"
                          ? "bg-emerald-50 text-[#2E7D32]"
                          : p.status === "FAILED"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold tabular-nums text-[#1C1917]">
                      ₹{p.amount}
                      {p.refundedAmount > 0 && (
                        <span className="ml-1.5 text-[10px] font-normal text-red-600">
                          (Refunded ₹{p.refundedAmount})
                        </span>
                      )}
                    </span>
                    {p.provider === "COD" &&
                    p.status === "PENDING" &&
                    p.orderStatus !== "CANCELLED" ? (
                      <button
                        type="button"
                        onClick={() => handleMarkCodPaid(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-[#2E7D32]"
                      >
                        <CheckCircle2 size={12} /> Mark Paid
                      </button>
                    ) : p.provider === "RAZORPAY" && p.status === "PAID" ? (
                      <button
                        type="button"
                        onClick={() => handleRefund(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-red-700"
                      >
                        <RotateCcw size={12} /> Refund
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F5EF]/50">
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-600">
                      {p.providerPaymentId ?? p.transactionReference ?? p.id.slice(0, 10)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/orders/${p.orderId}`}
                        className="font-mono font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {p.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1C1917]">
                      {p.customerName}
                    </td>
                    <td className="px-4 py-3 text-stone-600">{p.provider}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold">
                      ₹{p.amount}
                      {p.refundedAmount > 0 && (
                        <span className="block text-[10px] font-normal text-red-600">
                          Refunded ₹{p.refundedAmount}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          p.status === "PAID"
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : p.status === "FAILED"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.provider === "COD" &&
                      p.status === "PENDING" &&
                      p.orderStatus !== "CANCELLED" ? (
                        <button
                          type="button"
                          onClick={() => handleMarkCodPaid(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-[#2E7D32] hover:border-emerald-300"
                        >
                          <CheckCircle2 size={12} /> Mark Paid
                        </button>
                      ) : p.provider === "RAZORPAY" && p.status === "PAID" ? (
                        <button
                          type="button"
                          onClick={() => handleRefund(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-red-700 hover:border-red-300"
                        >
                          <RotateCcw size={12} /> Refund
                        </button>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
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

