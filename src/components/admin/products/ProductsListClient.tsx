"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  Package,
  Plus,
  Search,
  Send,
  Star,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isFeatured: boolean;
  startingPrice: number | null;
  totalStock: number;
  primaryImage: string | null;
  category: { id: string; name: string; slug: string };
  variants: { id: string; sku: string; weightGrams: number; stock: number }[];
  publishReadiness: { canPublish: boolean; issues: string[] };
  createdAt: string;
};

type CategoryOption = {
  id: string;
  name: string;
};

export default function ProductsListClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [items, setItems] = useState<AdminProductRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DRAFT" | "ACTIVE" | "ARCHIVED">("ALL");
  const [categoryId, setCategoryId] = useState("");
  const [featuredFilter, setFeaturedFilter] = useState<"all" | "featured" | "standard">("all");
  const [stockFilter, setStockFilter] = useState<"all" | "in_stock" | "low_stock" | "out_of_stock">("all");
  const [sortBy, setSortBy] = useState<"createdAt" | "name" | "updatedAt">("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "10",
      sortBy,
      sortDir,
    });
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (categoryId) params.set("categoryId", categoryId);
    if (featuredFilter !== "all") params.set("featured", featuredFilter);
    if (stockFilter !== "all") params.set("stock", stockFilter);
    return params.toString();
  }, [
    page,
    search,
    statusFilter,
    categoryId,
    featuredFilter,
    stockFilter,
    sortBy,
    sortDir,
  ]);

  const reloadProducts = useCallback(async () => {
    const res = await fetch(`/api/v1/admin/products?${buildQuery()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setItems(json.data.items ?? []);
      setTotalPages(json.meta?.totalPages ?? 1);
      setTotalCount(json.meta?.total ?? 0);
    }
  }, [buildQuery]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/v1/admin/products?${buildQuery()}`, {
        cache: "no-store",
      }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/categories", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([prodJson, catJson]) => {
        if (!active) return;
        if (prodJson?.success) {
          setItems(prodJson.data.items ?? []);
          setTotalPages(prodJson.meta?.totalPages ?? 1);
          setTotalCount(prodJson.meta?.total ?? 0);
        }
        if (catJson?.success) {
          setCategories(catJson.data.categories ?? []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [buildQuery]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === items.length && items.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((p) => p.id));
    }
  };

  const handleBulkStatus = async (status: "DRAFT" | "ACTIVE" | "ARCHIVED") => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const res = await fetch("/api/v1/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Bulk update blocked",
          description: json.message ?? "Could not update products.",
        });
        return;
      }
      pushToast({
        type: "success",
        title: `Updated ${selectedIds.length} product(s) to ${status}`,
      });
      setSelectedIds([]);
      await reloadProducts();
    } catch {
      pushToast({ type: "error", title: "Network error during bulk update" });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleArchive = async (product: AdminProductRow) => {
    const ok = await confirm({
      title: `Archive "${product.name}"?`,
      description:
        "Archived products are removed from storefront purchase while preserving historical order records.",
      confirmLabel: "Archive Product",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Archive failed",
          description: json.message,
        });
        return;
      }
      pushToast({ type: "success", title: "Product archived" });
      await reloadProducts();
    } catch {
      pushToast({ type: "error", title: "Network error archiving product" });
    }
  };

  const handlePublishSingle = async (product: AdminProductRow) => {
    try {
      const res = await fetch(`/api/v1/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ACTIVE" }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Cannot publish yet",
          description: json.message ?? "Add an image and active priced variant first.",
        });
        return;
      }
      pushToast({
        type: "success",
        title: `"${product.name}" published to storefront`,
      });
      await reloadProducts();
    } catch {
      pushToast({ type: "error", title: "Network error publishing product" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Products Catalog
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage cashew varieties, pricing variants, publishing status, and
            featured placement ({totalCount} total).
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center gap-2 rounded-xl bg-[#1C1917] px-4 py-2.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800"
        >
          <Plus size={15} />
          Add Product
        </Link>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#E7E2D8] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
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
            placeholder="Search name, slug, or SKU..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setCategoryId(e.target.value);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setStatusFilter(e.target.value as typeof statusFilter);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active (Published)</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        <select
          value={stockFilter}
          onChange={(e) => {
            setLoading(true);
            setPage(1);
            setStockFilter(e.target.value as typeof stockFilter);
          }}
          className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
        >
          <option value="all">All Stock Levels</option>
          <option value="in_stock">In Stock</option>
          <option value="low_stock">Has Low Stock</option>
          <option value="out_of_stock">Out of Stock</option>
        </select>

        <div className="flex gap-2">
          <select
            value={featuredFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setFeaturedFilter(e.target.value as typeof featuredFilter);
            }}
            className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700"
          >
            <option value="all">All Placements</option>
            <option value="featured">Featured Only</option>
            <option value="standard">Non-Featured</option>
          </select>
          <select
            value={`${sortBy}:${sortDir}`}
            onChange={(e) => {
              const [field, dir] = e.target.value.split(":") as [
                "createdAt" | "name" | "updatedAt",
                "asc" | "desc",
              ];
              setLoading(true);
              setSortBy(field);
              setSortDir(dir);
            }}
            className="rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs text-stone-700"
            aria-label="Sort products"
          >
            <option value="createdAt:desc">Newest</option>
            <option value="updatedAt:desc">Recently Updated</option>
            <option value="name:asc">Name A–Z</option>
            <option value="name:desc">Name Z–A</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/40 bg-[#FFFDF6] px-4 py-3 text-xs">
          <span className="font-medium text-[#1C1917]">
            {selectedIds.length} product(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatus("ACTIVE")}
              className="rounded-lg bg-[#2E7D32] px-3 py-1.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              Publish
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatus("DRAFT")}
              className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-medium text-stone-700 hover:bg-stone-50"
            >
              Move to Draft
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => handleBulkStatus("ARCHIVED")}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50"
            >
              Archive
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E2D8] bg-white">
        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-xl bg-stone-100"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <Package size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No products found
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Try adjusting your filters or create a new product.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-stone-100 md:hidden">
              {items.map((p) => (
                <div key={p.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${p.name}`}
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[#1C1917]"
                    />
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                      {p.primaryImage ? (
                        <Image
                          src={p.primaryImage}
                          alt={p.name}
                          fill
                          unoptimized
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-400">
                          <Package size={16} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="truncate text-sm font-semibold text-[#1C1917] hover:text-[#8B6914]"
                        >
                          {p.name}
                        </Link>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            p.status === "ACTIVE"
                              ? "bg-emerald-50 text-[#2E7D32]"
                              : p.status === "DRAFT"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        {p.category.name}
                        {p.isFeatured && " · Featured"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-4 tabular-nums">
                      <span>
                        Price:{" "}
                        <strong>
                          {p.startingPrice !== null
                            ? `₹${p.startingPrice}`
                            : "Unset"}
                        </strong>
                      </span>
                      <span>
                        Stock:{" "}
                        <strong
                          className={
                            p.totalStock <= 0
                              ? "text-red-600"
                              : "text-[#1C1917]"
                          }
                        >
                          {p.totalStock}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.status === "DRAFT" && p.publishReadiness.canPublish && (
                        <button
                          type="button"
                          onClick={() => handlePublishSingle(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D32] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          <Send size={11} /> Publish
                        </button>
                      )}
                      {p.status === "ACTIVE" && (
                        <Link
                          href={`/shop/${p.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${p.name} on storefront`}
                          className="rounded-lg border border-stone-200 p-1.5 text-[#2E7D32]"
                        >
                          <ExternalLink size={12} />
                        </Link>
                      )}
                      <Link
                        href={`/admin/products/${p.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-medium text-stone-700"
                      >
                        <Edit3 size={12} /> Edit
                      </Link>
                      {p.status !== "ARCHIVED" && (
                        <button
                          type="button"
                          onClick={() => handleArchive(p)}
                          aria-label={`Archive ${p.name}`}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-300 hover:text-red-600"
                        >
                          <Archive size={12} />
                        </button>
                      )}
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
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all products on page"
                      checked={
                        items.length > 0 && selectedIds.length === items.length
                      }
                      onChange={toggleSelectAll}
                      className="h-4 w-4 accent-[#1C1917]"
                    />
                  </th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">SKUs</th>
                  <th className="px-4 py-3 font-medium">Starting Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F7F5EF]/50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${p.name}`}
                        checked={selectedIds.includes(p.id)}
                        onChange={() => toggleSelect(p.id)}
                        className="h-4 w-4 accent-[#1C1917]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                          {p.primaryImage ? (
                            <Image
                              src={p.primaryImage}
                              alt={p.name}
                              fill
                              unoptimized
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-400">
                              <Package size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="font-semibold text-[#1C1917] hover:text-[#8B6914]"
                          >
                            {p.name}
                          </Link>
                          <p className="font-mono text-[10px] text-stone-400">
                            /{p.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-600">
                      {p.category.name}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-500">
                      {p.variants.length > 0
                        ? `${p.variants[0].sku}${
                            p.variants.length > 1
                              ? ` (+${p.variants.length - 1})`
                              : ""
                          }`
                        : "No variants"}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-[#1C1917]">
                      {p.startingPrice !== null ? (
                        `₹${p.startingPrice}`
                      ) : (
                        <span className="text-stone-400">Unconfigured</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <span
                        className={`font-semibold ${
                          p.totalStock <= 0
                            ? "text-red-600"
                            : "text-[#1C1917]"
                        }`}
                      >
                        {p.totalStock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            p.status === "ACTIVE"
                              ? "bg-emerald-50 text-[#2E7D32]"
                              : p.status === "DRAFT"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {p.status}
                        </span>
                        {p.status === "DRAFT" && !p.publishReadiness.canPublish && (
                          <span
                            className="text-[10px] text-amber-700"
                            title={p.publishReadiness.issues.join(" ")}
                          >
                            Needs setup
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {p.isFeatured ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8B6914]">
                          <Star size={12} fill="currentColor" /> Featured
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {p.status === "DRAFT" && p.publishReadiness.canPublish && (
                          <button
                            type="button"
                            onClick={() => handlePublishSingle(p)}
                            title="Publish to storefront"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2E7D32] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                          >
                            <Send size={11} /> Publish
                          </button>
                        )}
                        {p.status === "ACTIVE" && (
                          <Link
                            href={`/shop/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${p.name} on storefront`}
                            title="View on storefront"
                            className="rounded-lg border border-stone-200 p-1.5 text-[#2E7D32] hover:border-[#2E7D32]"
                          >
                            <ExternalLink size={13} />
                          </Link>
                        )}
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37] hover:text-[#1C1917]"
                        >
                          <Edit3 size={13} />
                        </Link>
                        {p.status !== "ARCHIVED" && (
                          <button
                            type="button"
                            onClick={() => handleArchive(p)}
                            aria-label={`Archive ${p.name}`}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-300 hover:text-red-600"
                          >
                            <Archive size={13} />
                          </button>
                        )}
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

