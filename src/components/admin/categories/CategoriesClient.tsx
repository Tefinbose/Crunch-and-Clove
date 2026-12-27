"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderTree,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";
import { slugifyText } from "@/lib/utils/slug";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  accentColor: string | null;
  isActive: boolean;
  showOnHomepage: boolean;
  sortOrder: number;
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

type FormState = {
  name: string;
  slug: string;
  description: string;
  image: string;
  accentColor: string;
  isActive: boolean;
  showOnHomepage: boolean;
  sortOrder: number;
};

const EMPTY_FORM: FormState = {
  name: "",
  slug: "",
  description: "",
  image: "",
  accentColor: "#D4AF37",
  isActive: true,
  showOnHomepage: true,
  sortOrder: 0,
};

export default function CategoriesClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "active" | "inactive">("all");
  const [cloudinaryReady, setCloudinaryReady] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const refreshCategories = useCallback(
    async (qValue: string, activeVal: "all" | "active" | "inactive") => {
      const params = new URLSearchParams();
      if (qValue.trim()) params.set("q", qValue.trim());
      if (activeVal !== "all") params.set("active", activeVal);
      const res = await fetch(`/api/v1/admin/categories?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCategories(json.data.categories ?? []);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (activeFilter !== "all") params.set("active", activeFilter);

    Promise.all([
      fetch(`/api/v1/admin/categories?${params.toString()}`, {
        cache: "no-store",
      }).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/uploads", { cache: "no-store" }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([catJson, upJson]) => {
        if (!active) return;
        if (catJson?.success) {
          setCategories(catJson.data.categories ?? []);
        }
        if (upJson?.success) {
          setCloudinaryReady(Boolean(upJson.data?.cloudinaryConfigured));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, activeFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setSlugLocked(false);
    setForm({
      ...EMPTY_FORM,
      sortOrder: categories.length + 1,
    });
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryRow) => {
    setEditing(cat);
    setSlugLocked(true);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      image: cat.image ?? "",
      accentColor: cat.accentColor ?? "#D4AF37",
      isActive: cat.isActive,
      showOnHomepage: cat.showOnHomepage,
      sortOrder: cat.sortOrder,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "crunch-and-clove/categories");
      const res = await fetch("/api/v1/admin/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Upload failed",
          description: json.message ?? "Could not upload image.",
        });
        return;
      }
      setForm((prev) => ({ ...prev, image: json.data.url }));
      pushToast({ type: "success", title: "Category image uploaded" });
    } catch {
      pushToast({ type: "error", title: "Upload request failed" });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = editing
        ? `/api/v1/admin/categories/${editing.id}`
        : "/api/v1/admin/categories";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          description: form.description || null,
          image: form.image || null,
          accentColor: form.accentColor || null,
          isActive: form.isActive,
          showOnHomepage: form.showOnHomepage,
          sortOrder: Number(form.sortOrder) || 0,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Save failed",
          description:
            json.error?.details?.[0]?.message ??
            json.message ??
            "Please check form inputs.",
        });
        return;
      }

      pushToast({
        type: "success",
        title: editing ? "Category updated" : "Category created",
      });
      setModalOpen(false);
      await refreshCategories(search, activeFilter);
    } catch {
      pushToast({ type: "error", title: "Network error while saving category" });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: CategoryRow) => {
    try {
      const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !cat.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Update failed",
          description: json.message,
        });
        return;
      }
      pushToast({
        type: "success",
        title: !cat.isActive ? "Category activated" : "Category deactivated",
      });
      await refreshCategories(search, activeFilter);
    } catch {
      pushToast({ type: "error", title: "Network error" });
    }
  };

  const handleDelete = async (cat: CategoryRow) => {
    if (cat.productCount > 0) {
      pushToast({
        type: "error",
        title: "Cannot delete category",
        description: `${cat.productCount} product(s) belong to "${cat.name}". Reassign them or deactivate this category instead.`,
      });
      return;
    }

    const ok = await confirm({
      title: `Delete "${cat.name}"?`,
      description:
        "This empty category will be permanently removed from the catalog.",
      confirmLabel: "Delete Category",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        pushToast({
          type: "error",
          title: "Delete failed",
          description: json.message,
        });
        return;
      }
      pushToast({ type: "success", title: "Category deleted" });
      await refreshCategories(search, activeFilter);
    } catch {
      pushToast({ type: "error", title: "Network error" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#1C1917]">
            Categories
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Organize storefront collections, navigation menus, homepage cards, and
            shop filters.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1C1917] px-4 py-2.5 text-xs font-semibold text-[#D4AF37] transition hover:bg-stone-800"
        >
          <Plus size={15} />
          Add Category
        </button>
      </div>

      {/* Filter Bar */}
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
            placeholder="Search categories..."
            className="w-full bg-transparent text-xs text-[#1C1917] placeholder:text-stone-400 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {(["all", "active", "inactive"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setLoading(true);
                setActiveFilter(status);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition ${
                activeFilter === status
                  ? "border-[#1C1917] bg-[#1C1917] text-[#D4AF37]"
                  : "border-[#E7E2D8] bg-white text-stone-600 hover:border-[#D4AF37]"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Table / Cards */}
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
        ) : categories.length === 0 ? (
          <div className="py-16 text-center">
            <FolderTree size={28} className="mx-auto text-stone-300" />
            <p className="mt-3 text-sm font-medium text-[#1C1917]">
              No categories found
            </p>
            <p className="mt-1 text-xs text-stone-500">
              Create your first category or clear search filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-stone-100 bg-[#F7F5EF] text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Slug</th>
                  <th className="px-4 py-3 font-medium">Products</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Homepage</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#F7F5EF]/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
                          {cat.image ? (
                            <Image
                              src={cat.image}
                              alt={cat.name}
                              fill
                              unoptimized
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-stone-400">
                              <FolderTree size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#1C1917]">
                              {cat.name}
                            </span>
                            {cat.accentColor && (
                              <span
                                className="inline-block h-2.5 w-2.5 rounded-full border border-black/10"
                                style={{ backgroundColor: cat.accentColor }}
                                title={cat.accentColor}
                              />
                            )}
                          </div>
                          {cat.description && (
                            <p className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-stone-500">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-stone-500">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-medium text-[#1C1917]">
                      {cat.productCount}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-stone-600">
                      {cat.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      {cat.showOnHomepage ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-medium text-[#8B6914]">
                          <CheckCircle2 size={11} /> Shown
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] text-stone-500">
                          Hidden
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          cat.isActive
                            ? "bg-emerald-50 text-[#2E7D32]"
                            : "bg-stone-100 text-stone-500"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          aria-label={`Edit ${cat.name}`}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37] hover:text-[#1C1917]"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(cat)}
                          title={cat.isActive ? "Deactivate" : "Activate"}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:border-[#D4AF37] hover:text-[#1C1917]"
                        >
                          {cat.isActive ? (
                            <EyeOff size={13} />
                          ) : (
                            <Eye size={13} />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(cat)}
                          aria-label={`Delete ${cat.name}`}
                          className="rounded-lg border border-stone-200 p-1.5 text-stone-500 hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E7E2D8] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <h2 className="text-lg font-semibold text-[#1C1917]">
                {editing ? `Edit ${editing.name}` : "Create Category"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4 text-xs">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-stone-700">
                    Category Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: val,
                        slug: slugLocked ? prev.slug : slugifyText(val),
                      }));
                    }}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Slug *
                  </label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setForm((prev) => ({
                        ...prev,
                        slug: slugifyText(e.target.value),
                      }));
                    }}
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-[#1C1917] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-stone-700">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Short collection tagline or summary..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block font-medium text-stone-700">
                    Category Image URL (HTTPS or /images/...)
                  </label>
                  {cloudinaryReady && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[#8B6914] hover:underline">
                      <Upload size={12} />
                      {uploading ? "Uploading..." : "Upload to Cloudinary"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploading}
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file);
                        }}
                      />
                    </label>
                  )}
                </div>
                <input
                  value={form.image}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, image: e.target.value }))
                  }
                  placeholder="https://images.unsplash.com/..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 text-[#1C1917] focus:border-[#D4AF37] focus:outline-none"
                />
                {!cloudinaryReady && (
                  <p className="mt-1 text-[11px] text-stone-400">
                    Cloudinary upload disabled (keys not configured); HTTPS URLs and local /images/ paths work directly.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-stone-700">
                    Accent Color
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={form.accentColor || "#D4AF37"}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          accentColor: e.target.value,
                        }))
                      }
                      className="h-9 w-11 cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
                    />
                    <input
                      value={form.accentColor}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          accentColor: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-[#1C1917]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-stone-700">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sortOrder: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2 tabular-nums text-[#1C1917]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-5 pt-1">
                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-stone-300 accent-[#1C1917]"
                  />
                  Active on storefront
                </label>

                <label className="flex items-center gap-2 text-stone-700">
                  <input
                    type="checkbox"
                    checked={form.showOnHomepage}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        showOnHomepage: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 rounded border-stone-300 accent-[#1C1917]"
                  />
                  Show in Homepage grid
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-stone-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-stone-200 px-4 py-2 font-medium text-stone-600 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#1C1917] px-5 py-2 font-semibold text-[#D4AF37] hover:bg-stone-800 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

