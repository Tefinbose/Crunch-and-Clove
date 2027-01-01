"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
  UserCheck,
  Users,
  UserX,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type CustomerRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: string | null;
  addressCount: number;
};

export default function CustomersListClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [items, setItems] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "inactive">("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const reloadCustomers = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search.trim()) params.set("q", search.trim());
    if (status !== "all") params.set("status", status);

    const res = await fetch(`/api/v1/admin/customers?${params.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setItems(json.data.items ?? []);
      setTotalPages(json.meta?.totalPages ?? 1);
    }
  }, [page, search, status]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search.trim()) params.set("q", search.trim());
    if (status !== "all") params.set("status", status);

    fetch(`/api/v1/admin/customers?${params.toString()}`, { cache: "no-store" })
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
  }, [page, search, status]);

  const handleToggleStatus = async (c: CustomerRow) => {
    const nextActive = !c.isActive;
    const ok = await confirm({
      title: `${nextActive ? "Activate" : "Deactivate"} customer account?`,
      description: nextActive
        ? `${c.email} will regain access to sign in and place orders.`
        : `${c.email} will be signed out immediately and prevented from logging in.`,
      confirmLabel: nextActive ? "Activate Account" : "Deactivate Account",
      tone: nextActive ? "default" : "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/v1/admin/customers/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Update failed", description: json.message });
      return;
    }
    pushToast({
      type: "success",
      title: nextActive ? "Customer activated" : "Customer deactivated",
    });
    await reloadCustomers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
          Customers
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Review registered customer profiles, order activity, saved addresses,
          and account status.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-stone-200 bg-[#F7F5EF] px-3 py-2 sm:max-w-xs">
          <Search size={15} className="shrink-0 text-stone-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search name, email, or phone..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {(["all", "active", "inactive"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setStatus(st);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                status === st
                  ? "border-[#1C1917] bg-[#1C1917] text-[#D4AF37]"
                  : "border-[#E7E2D8] bg-white text-stone-600 hover:border-[#D4AF37]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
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
            <Users size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No customer accounts found
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Customer accounts appear here after registration.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-stone-100 md:hidden">
              {items.map((c) => (
                <div key={c.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="truncate text-sm font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {c.name ?? "Customer"}
                      </Link>
                      <p className="truncate text-xs text-stone-500">
                        {c.email}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        c.isActive
                          ? "bg-emerald-50 text-[#2E7D32]"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {c.isActive ? "Active" : "Deactivated"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="tabular-nums text-stone-600">
                      {c.totalOrders} orders ·{" "}
                      <strong className="text-[#1C1917]">
                        ₹{c.totalSpent.toLocaleString("en-IN")}
                      </strong>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700"
                      >
                        <Eye size={12} /> View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(c)}
                        aria-label={
                          c.isActive
                            ? "Deactivate customer"
                            : "Activate customer"
                        }
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-600"
                      >
                        {c.isActive ? (
                          <UserX size={13} />
                        ) : (
                          <UserCheck size={13} />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium">Orders</th>
                  <th className="px-4 py-3 font-medium">Total Spent</th>
                  <th className="px-4 py-3 font-medium">Last Order</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-[#F7F5EF]/50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="font-semibold text-[#1C1917] hover:text-[#8B6914]"
                      >
                        {c.name ?? "Customer"}
                      </Link>
                      <p className="text-[11px] text-stone-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {c.phone ?? "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-[#1C1917]">
                      {c.totalOrders}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-[#1C1917]">
                      ₹{c.totalSpent.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {c.lastOrderDate
                        ? new Date(c.lastOrderDate).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          c.isActive
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {c.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/customers/${c.id}`}
                          aria-label={`View ${c.name ?? c.email}`}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37]"
                        >
                          <Eye size={13} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          title={
                            c.isActive
                              ? "Deactivate customer"
                              : "Activate customer"
                          }
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37]"
                        >
                          {c.isActive ? (
                            <UserX size={13} />
                          ) : (
                            <UserCheck size={13} />
                          )}
                        </button>
                      </div>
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

