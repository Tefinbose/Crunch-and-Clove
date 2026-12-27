"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  History,
  PackageCheck,
  PackageX,
  Search,
  Warehouse,
  X,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";

type InventoryVariantRow = {
  id: string;
  productId: string;
  sku: string;
  weightGrams: number;
  price: number | null;
  stock: number;
  lowStockLimit: number;
  isActive: boolean;
  stockState: "OUT" | "LOW" | "HEALTHY";
  product: {
    id: string;
    name: string;
    slug: string;
    status: string;
    category: { id: string; name: string };
  };
};

type MovementRow = {
  id: string;
  variantId: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  note: string | null;
  createdAt: string;
  variant: {
    id: string;
    sku: string;
    weightGrams: number;
    product: { id: string; name: string; slug: string };
  };
};

type InventorySummary = {
  totalVariants: number;
  outOfStockCount: number;
  lowStockCount: number;
  healthyCount: number;
  totalUnits: number;
};

export default function InventoryClient() {
  const { pushToast } = useToast();
  const searchParams = useSearchParams();
  const initialStockParam = searchParams.get("stockStatus");
  const initialStockFilter: "all" | "healthy" | "low" | "out" =
    initialStockParam === "healthy" ||
      initialStockParam === "low" ||
      initialStockParam === "out"
      ? initialStockParam
      : "all";

  const [tab, setTab] = useState<"stock" | "movements">("stock");
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "healthy" | "low" | "out">(
    initialStockFilter,
  );
  const [movementType, setMovementType] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [variants, setVariants] = useState<InventoryVariantRow[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [movements, setMovements] = useState<MovementRow[]>([]);

  const [adjusting, setAdjusting] = useState<InventoryVariantRow | null>(null);
  const [adjustType, setAdjustType] = useState<"STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT">("STOCK_IN");
  const [adjustQty, setAdjustQty] = useState("10");
  const [adjustNote, setAdjustNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reloadCurrentTab = useCallback(
    async (
      currentTab: "stock" | "movements",
      currentPage: number,
      q: string,
      sFilter: string,
      mType: string,
    ) => {
      const params = new URLSearchParams({
        tab: currentTab,
        page: String(currentPage),
        limit: "15",
      });
      if (q.trim()) params.set("q", q.trim());
      if (currentTab === "stock" && sFilter !== "all") {
        params.set("stockStatus", sFilter);
      }
      if (currentTab === "movements" && mType) {
        params.set("type", mType);
      }

      const res = await fetch(`/api/v1/admin/inventory?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        if (currentTab === "stock") {
          setVariants(json.data.items ?? []);
          setSummary(json.data.summary ?? null);
        } else {
          setMovements(json.data.items ?? []);
        }
        setTotalPages(json.meta?.totalPages ?? 1);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      tab,
      page: String(page),
      limit: "15",
    });
    if (search.trim()) params.set("q", search.trim());
    if (tab === "stock" && stockFilter !== "all") {
      params.set("stockStatus", stockFilter);
    }
    if (tab === "movements" && movementType) {
      params.set("type", movementType);
    }

    fetch(`/api/v1/admin/inventory?${params.toString()}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json?.success) return;
        if (tab === "stock") {
          setVariants(json.data.items ?? []);
          setSummary(json.data.summary ?? null);
        } else {
          setMovements(json.data.items ?? []);
        }
        setTotalPages(json.meta?.totalPages ?? 1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tab, page, search, stockFilter, movementType]);

  const openAdjustModal = (row: InventoryVariantRow) => {
    setAdjusting(row);
    setAdjustType("STOCK_IN");
    setAdjustQty("10");
    setAdjustNote("");
  };

  const previewStock = (() => {
    if (!adjusting) return 0;
    const num = Number(adjustQty);
    if (!Number.isFinite(num) || num < 0) return adjusting.stock;
    if (adjustType === "STOCK_IN") return adjusting.stock + num;
    if (adjustType === "STOCK_OUT") return adjusting.stock - num;
    return num;
  })();

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/admin/inventory/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: adjusting.id,
          type: adjustType,
          quantity: Number(adjustQty),
          note: adjustNote,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Stock update rejected",
          description:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Could not adjust stock.",
        });
        return;
      }

      pushToast({
        type: "success",
        title: "Stock updated",
        description: `${adjusting.sku}: ${json.data.adjustment.previousStock} -> ${json.data.adjustment.newStock} units`,
      });
      setAdjusting(null);
      await reloadCurrentTab(tab, page, search, stockFilter, movementType);
    } catch {
      pushToast({ type: "error", title: "Network error adjusting stock" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Control variant stock counts atomically and audit every stock
            addition, reduction, or correction.
          </p>
        </div>

        <div className="flex rounded-xl border border-[#E7E2D8] bg-white p-1">
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setPage(1);
              setTab("stock");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${tab === "stock"
                ? "bg-[#1C1917] text-[#D4AF37]"
                : "text-stone-600 hover:text-[#1C1917]"
              }`}
          >
            <Warehouse size={14} /> Stock Levels
          </button>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setPage(1);
              setTab("movements");
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${tab === "movements"
                ? "bg-[#1C1917] text-[#D4AF37]"
                : "text-stone-600 hover:text-[#1C1917]"
              }`}
          >
            <History size={14} /> Movement History
          </button>
        </div>
      </div>

      {/* Alert Summary Strip */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span>Total Units in Stock</span>
              <Warehouse size={16} className="text-[#8B6914]" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
              {summary.totalUnits}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7E2D8] bg-white p-4">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span>Healthy Variants</span>
              <PackageCheck size={16} className="text-[#2E7D32]" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-[#1C1917]">
              {summary.healthyCount}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
            <div className="flex items-center justify-between text-xs text-amber-800">
              <span>Low-Stock Alerts</span>
              <AlertTriangle size={16} className="text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-amber-900">
              {summary.lowStockCount}
            </p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4">
            <div className="flex items-center justify-between text-xs text-red-700">
              <span>Out-of-Stock Variants</span>
              <PackageX size={16} className="text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-red-900">
              {summary.outOfStockCount}
            </p>
          </div>
        </div>
      )}

      {/* Search & Filters */}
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
            placeholder="Search SKU or product name..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        {tab === "stock" ? (
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "all", label: "All Variants" },
                { key: "out", label: "Out of Stock" },
                { key: "low", label: "Low Stock" },
                { key: "healthy", label: "Healthy" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage(1);
                  setStockFilter(opt.key);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${stockFilter === opt.key
                    ? "border-[#1C1917] bg-[#1C1917] text-[#D4AF37]"
                    : "border-[#E7E2D8] bg-white text-stone-600 hover:border-[#D4AF37]"
                  }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : (
          <select
            value={movementType}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setMovementType(e.target.value);
            }}
            className="rounded-xl border border-[#E7E2D8] bg-white px-3.5 py-2 text-xs font-medium text-stone-700"
          >
            <option value="">All Movement Types</option>
            <option value="STOCK_IN">STOCK_IN (Addition)</option>
            <option value="STOCK_OUT">STOCK_OUT (Reduction)</option>
            <option value="ADJUSTMENT">ADJUSTMENT (Correction)</option>
            <option value="ORDER">ORDER</option>
            <option value="RETURN">RETURN</option>
          </select>
        )}
      </div>

      {/* Main Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-xl bg-stone-100"
              />
            ))}
          </div>
        ) : tab === "stock" ? (
          variants.length === 0 ? (
            <p className="py-12 text-center text-sm text-stone-500">
              No product variants match this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">SKU</th>
                    <th className="px-4 py-3 font-medium">Product</th>
                    <th className="px-4 py-3 font-medium">Pack</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Low Limit</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {variants.map((v) => (
                    <tr key={v.id} className="hover:bg-[#F7F5EF]/50">
                      <td className="px-4 py-3 font-mono text-[11px] font-medium text-[#1C1917]">
                        {v.sku}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/admin/products/${v.productId}/edit`}
                          className="font-semibold text-[#1C1917] hover:text-[#8B6914]"
                        >
                          {v.product.name}
                        </Link>
                        <p className="text-[11px] text-stone-400">
                          {v.product.category.name} · {v.product.status}
                        </p>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-stone-600">
                        {v.weightGrams} g
                      </td>
                      <td className="px-4 py-3 tabular-nums text-stone-700">
                        {v.price !== null ? `₹${v.price}` : "Unset"}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-[#1C1917]">
                        {v.stock}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-stone-500">
                        {v.lowStockLimit}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${v.stockState === "OUT"
                              ? "bg-red-50 text-red-700"
                              : v.stockState === "LOW"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-[#2E7D32]"
                            }`}
                        >
                          {v.stockState === "OUT"
                            ? "Out of Stock"
                            : v.stockState === "LOW"
                              ? "Low Stock"
                              : "In Stock"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openAdjustModal(v)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-[11px] font-medium text-[#1C1917] hover:border-[#D4AF37] hover:bg-[#F7F5EF]"
                        >
                          <ArrowDownUp size={12} /> Adjust Stock
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : movements.length === 0 ? (
          <p className="py-12 text-center text-sm text-stone-500">
            No inventory movements recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">SKU</th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Change</th>
                  <th className="px-4 py-3 font-medium">Reason / Note</th>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {movements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#1C1917]">
                      {m.variant.sku}
                    </td>
                    <td className="px-4 py-3 font-medium text-[#1C1917]">
                      {m.variant.product.name} ({m.variant.weightGrams} g)
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${m.type === "STOCK_IN" || m.type === "RETURN"
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : m.type === "STOCK_OUT" || m.type === "ORDER"
                              ? "bg-red-50 text-red-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                      >
                        {m.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-700">
                      {m.previousStock} &rarr; <strong>{m.newStock}</strong>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {m.note ?? "—"}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

      {/* Stock Adjustment Modal */}
      {adjusting && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-[#1C1917]">
                  Adjust Stock — {adjusting.sku}
                </h2>
                <p className="text-xs text-stone-500">
                  {adjusting.product.name} ({adjusting.weightGrams} g) · Current:{" "}
                  <strong className="tabular-nums">{adjusting.stock}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjusting(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="mt-5 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-stone-700">
                  Operation Type
                </label>
                <select
                  value={adjustType}
                  onChange={(e) =>
                    setAdjustType(e.target.value as "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT")
                  }
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
                >
                  <option value="STOCK_IN">Addition (Restock / Batch Received)</option>
                  <option value="STOCK_OUT">Reduction (Damaged / Samples / Shrinkage)</option>
                  <option value="ADJUSTMENT">Correction (Set Exact Count)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  {adjustType === "ADJUSTMENT"
                    ? "Exact New Stock Count"
                    : "Quantity"}
                </label>
                <input
                  type="number"
                  required
                  min={adjustType === "ADJUSTMENT" ? 0 : 1}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums text-[#1C1917]"
                />
                <p
                  className={`mt-1.5 text-[11px] font-medium ${previewStock < 0 ? "text-red-600" : "text-stone-500"
                    }`}
                >
                  Projected new stock: {previewStock} units
                  {previewStock < 0 && " (negative stock is blocked)"}
                </p>
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Reason / Audit Note *
                </label>
                <input
                  required
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="e.g., Weekly small-batch roast restock"
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
                <button
                  type="button"
                  onClick={() => setAdjusting(null)}
                  className="rounded-xl border border-stone-200 px-4 py-2 font-medium text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || previewStock < 0}
                  className="rounded-xl bg-[#1C1917] px-5 py-2 font-semibold text-[#D4AF37] disabled:opacity-50"
                >
                  {submitting ? "Updating..." : "Apply Stock Update"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

