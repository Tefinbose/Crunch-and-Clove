"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type CouponRow = {
  id: string;
  code: string;
  description: string | null;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderAmount: number | null;
  maxDiscount: number | null;
  freeShipping: boolean;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usedCount: number;
  redemptionCount: number;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
};

type OptionItem = { id: string; name: string };

type CouponForm = {
  code: string;
  description: string;
  type: "PERCENTAGE" | "FIXED";
  value: string;
  minOrderAmount: string;
  maxDiscount: string;
  freeShipping: boolean;
  usageLimit: string;
  perCustomerLimit: string;
  startsAt: string;
  expiresAt: string;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  isActive: boolean;
};

const EMPTY_FORM: CouponForm = {
  code: "",
  description: "",
  type: "PERCENTAGE",
  value: "10",
  minOrderAmount: "",
  maxDiscount: "",
  freeShipping: false,
  usageLimit: "",
  perCustomerLimit: "",
  startsAt: "",
  expiresAt: "",
  applicableProductIds: [],
  applicableCategoryIds: [],
  isActive: true,
};

function toDateInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16);
}

export default function CouponsClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [categories, setCategories] = useState<OptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive" | "expired"
  >("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CouponRow | null>(null);
  const [form, setForm] = useState<CouponForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const reloadCoupons = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    const res = await fetch(`/api/v1/admin/coupons?${params.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (res.ok && json.success) {
      setCoupons(json.data.coupons ?? []);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);

    Promise.all([
      fetch(`/api/v1/admin/coupons?${params.toString()}`, {
        cache: "no-store",
      }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/categories", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch("/api/v1/admin/products?limit=50", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([couponJson, catJson, prodJson]) => {
        if (!active) return;
        if (couponJson?.success) setCoupons(couponJson.data.coupons ?? []);
        if (catJson?.success) setCategories(catJson.data.categories ?? []);
        if (prodJson?.success) setProducts(prodJson.data.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: CouponRow) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description ?? "",
      type: c.type,
      value: String(c.value),
      minOrderAmount: c.minOrderAmount !== null ? String(c.minOrderAmount) : "",
      maxDiscount: c.maxDiscount !== null ? String(c.maxDiscount) : "",
      freeShipping: c.freeShipping,
      usageLimit: c.usageLimit !== null ? String(c.usageLimit) : "",
      perCustomerLimit:
        c.perCustomerLimit !== null ? String(c.perCustomerLimit) : "",
      startsAt: toDateInputValue(c.startsAt),
      expiresAt: toDateInputValue(c.expiresAt),
      applicableProductIds: c.applicableProductIds,
      applicableCategoryIds: c.applicableCategoryIds,
      isActive: c.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        description: form.description.trim() || null,
        type: form.type,
        value: Number(form.value),
        minOrderAmount: form.minOrderAmount.trim()
          ? Number(form.minOrderAmount)
          : null,
        maxDiscount: form.maxDiscount.trim() ? Number(form.maxDiscount) : null,
        freeShipping: form.freeShipping,
        usageLimit: form.usageLimit.trim() ? Number(form.usageLimit) : null,
        perCustomerLimit: form.perCustomerLimit.trim()
          ? Number(form.perCustomerLimit)
          : null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt
          ? new Date(form.expiresAt).toISOString()
          : null,
        applicableProductIds: form.applicableProductIds,
        applicableCategoryIds: form.applicableCategoryIds,
        isActive: form.isActive,
      };

      const url = editing
        ? `/api/v1/admin/coupons/${editing.id}`
        : "/api/v1/admin/coupons";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Save failed",
          description:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Could not save coupon.",
        });
        return;
      }

      pushToast({
        type: "success",
        title: editing ? "Coupon updated" : "Coupon created",
      });
      setModalOpen(false);
      await reloadCoupons();
    } catch {
      pushToast({ type: "error", title: "Network error saving coupon" });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (c: CouponRow) => {
    const res = await fetch(`/api/v1/admin/coupons/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Update failed", description: json.message });
      return;
    }
    pushToast({
      type: "success",
      title: !c.isActive ? "Coupon activated" : "Coupon deactivated",
    });
    await reloadCoupons();
  };

  const handleDelete = async (c: CouponRow) => {
    const ok = await confirm({
      title: `Delete coupon ${c.code}?`,
      description:
        "Coupons with existing redemptions cannot be deleted and should be deactivated instead.",
      confirmLabel: "Delete Coupon",
      tone: "danger",
    });
    if (!ok) return;

    const res = await fetch(`/api/v1/admin/coupons/${c.id}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      pushToast({ type: "error", title: "Delete blocked", description: json.message });
      return;
    }
    pushToast({ type: "success", title: "Coupon deleted" });
    await reloadCoupons();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Coupons &amp; Offers
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Configure percentage or fixed discounts, minimum order thresholds,
            usage caps, and category/product restrictions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1C1917] px-4 py-2.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800"
        >
          <Plus size={15} /> Create Coupon
        </button>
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
              setSearch(e.target.value);
            }}
            placeholder="Search coupon code..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "active", "inactive", "expired"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setLoading(true);
                setStatusFilter(st);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === st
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
        ) : coupons.length === 0 ? (
          <div className="py-16 text-center">
            <Tag size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No coupons configured
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Create your first promotional code to enable cart discounts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Discount</th>
                  <th className="px-4 py-3 font-medium">Min Order</th>
                  <th className="px-4 py-3 font-medium">Usage</th>
                  <th className="px-4 py-3 font-medium">Validity</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {coupons.map((c) => {
                  const expired = Boolean(
                    c.expiresAt && new Date(c.expiresAt) <= new Date(),
                  );
                  return (
                    <tr key={c.id} className="hover:bg-[#F7F5EF]/50">
                      <td className="px-4 py-3">
                        <span className="rounded-lg bg-[#1C1917] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#D4AF37]">
                          {c.code}
                        </span>
                        {c.description && (
                          <p className="mt-1 max-w-xs truncate text-[11px] text-stone-500">
                            {c.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-[#1C1917]">
                        {c.type === "PERCENTAGE"
                          ? `${c.value}% OFF`
                          : `₹${c.value} OFF`}
                        {c.maxDiscount !== null && (
                          <span className="block text-[10px] font-normal text-stone-500">
                            Max ₹{c.maxDiscount}
                          </span>
                        )}
                        {c.freeShipping && (
                          <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-[#2E7D32]">
                            + Free Shipping
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-stone-600">
                        {c.minOrderAmount !== null
                          ? `₹${c.minOrderAmount}`
                          : "None"}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-stone-600">
                        {c.usedCount}
                        {c.usageLimit !== null ? ` / ${c.usageLimit}` : " uses"}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-stone-500">
                        {c.expiresAt
                          ? `Until ${new Date(c.expiresAt).toLocaleDateString()}`
                          : "No expiry"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(c)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            expired
                              ? "bg-red-50 text-red-700"
                              : c.isActive
                                ? "bg-emerald-50 text-[#2E7D32]"
                                : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {expired ? (
                            "Expired"
                          ) : c.isActive ? (
                            <>
                              <CheckCircle2 size={10} /> Active
                            </>
                          ) : (
                            "Inactive"
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            aria-label={`Edit ${c.code}`}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37]"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            aria-label={`Delete ${c.code}`}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-300 hover:text-red-600"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="text-lg font-semibold text-[#1C1917]">
                {editing ? `Edit Coupon ${editing.code}` : "Create Coupon"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-stone-700">
                    Coupon Code *
                  </label>
                  <input
                    required
                    value={form.code}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        code: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="FESTIVE15"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono uppercase text-[#1C1917]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700">
                    Description
                  </label>
                  <input
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    placeholder="15% off seasonal harvest packs"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Discount Type *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        type: e.target.value as "PERCENTAGE" | "FIXED",
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[#1C1917]"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Discount Value *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={form.value}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, value: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums text-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Minimum Order Amount (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.minOrderAmount}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, minOrderAmount: e.target.value }))
                    }
                    placeholder="Optional"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Maximum Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.maxDiscount}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, maxDiscount: e.target.value }))
                    }
                    placeholder="Optional (for percentage)"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Total Usage Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.usageLimit}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, usageLimit: e.target.value }))
                    }
                    placeholder="Unlimited"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Per-Customer Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.perCustomerLimit}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        perCustomerLimit: e.target.value,
                      }))
                    }
                    placeholder="Unlimited"
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Starts At
                  </label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, startsAt: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Expires At
                  </label>
                  <input
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, expiresAt: e.target.value }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2"
                  />
                </div>
              </div>

              {/* Optional Scopes */}
              <div className="grid gap-4 rounded-xl border border-stone-100 bg-[#F7F5EF] p-4 sm:grid-cols-2">
                <div>
                  <p className="font-medium text-stone-700">
                    Restrict to Categories (optional)
                  </p>
                  <div className="mt-2 max-h-28 space-y-1.5 overflow-y-auto">
                    {categories.map((cat) => (
                      <label key={cat.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.applicableCategoryIds.includes(cat.id)}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              applicableCategoryIds: e.target.checked
                                ? [...p.applicableCategoryIds, cat.id]
                                : p.applicableCategoryIds.filter(
                                    (id) => id !== cat.id,
                                  ),
                            }))
                          }
                          className="accent-[#1C1917]"
                        />
                        <span>{cat.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-medium text-stone-700">
                    Restrict to Products (optional)
                  </p>
                  <div className="mt-2 max-h-28 space-y-1.5 overflow-y-auto">
                    {products.map((prod) => (
                      <label key={prod.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={form.applicableProductIds.includes(prod.id)}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              applicableProductIds: e.target.checked
                                ? [...p.applicableProductIds, prod.id]
                                : p.applicableProductIds.filter(
                                    (id) => id !== prod.id,
                                  ),
                            }))
                          }
                          className="accent-[#1C1917]"
                        />
                        <span className="truncate">{prod.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#1C1917]"
                  />
                  Coupon Active
                </label>

                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    checked={form.freeShipping}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, freeShipping: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#1C1917]"
                  />
                  Includes Free Shipping Offer
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-stone-200 px-4 py-2 font-medium text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1C1917] px-5 py-2 font-semibold text-[#D4AF37] disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

