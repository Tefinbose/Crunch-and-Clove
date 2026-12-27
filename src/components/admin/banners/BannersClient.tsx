"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type BannerRow = {
  id: string;
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  image: string;
  mobileImage: string | null;
  buttonText: string | null;
  buttonLink: string | null;
  tag: string | null;
  badgeTitle: string | null;
  badgeSub: string | null;
  accentColor: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  sortOrder: number;
};

type BannerForm = {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  mobileImage: string;
  buttonText: string;
  buttonLink: string;
  tag: string;
  badgeTitle: string;
  badgeSub: string;
  accentColor: string;
  startsAt: string;
  expiresAt: string;
  isActive: boolean;
};

const EMPTY_FORM: BannerForm = {
  eyebrow: "Curated by Elite Bazaar",
  title: "A Taste of\nPure Indulgence.",
  subtitle: "",
  image: "",
  mobileImage: "",
  buttonText: "Explore Collection",
  buttonLink: "/shop",
  tag: "Signature",
  badgeTitle: "Small-Batch Cashews",
  badgeSub: "200 g — Resealable",
  accentColor: "#D4AF37",
  startsAt: "",
  expiresAt: "",
  isActive: true,
};

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

function getScheduleState(banner: BannerRow) {
  if (!banner.isActive) {
    return { label: "Inactive", cls: "bg-stone-100 text-stone-600" };
  }
  const now = Date.now();
  if (banner.startsAt && new Date(banner.startsAt).getTime() > now) {
    return { label: "Scheduled", cls: "bg-amber-50 text-amber-700" };
  }
  if (banner.expiresAt && new Date(banner.expiresAt).getTime() <= now) {
    return { label: "Expired", cls: "bg-red-50 text-red-700" };
  }
  return { label: "Live", cls: "bg-emerald-50 text-emerald-700" };
}

export default function BannersClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [banners, setBanners] = useState<BannerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cloudinaryEnabled, setCloudinaryEnabled] = useState(false);
  const [uploadingField, setUploadingField] = useState<"image" | "mobileImage" | null>(
    null,
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BannerRow | null>(null);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [bannerRes, uploadRes] = await Promise.all([
        fetch("/api/v1/admin/banners", { cache: "no-store" }),
        fetch("/api/v1/admin/uploads", { cache: "no-store" }),
      ]);
      const bannerJson = await bannerRes.json();
      if (!bannerRes.ok || !bannerJson.success) {
        throw new Error(bannerJson.message || "Failed to load banners");
      }
      setBanners(bannerJson.data.banners ?? []);

      if (uploadRes.ok) {
        const uploadJson = await uploadRes.json();
        setCloudinaryEnabled(Boolean(uploadJson?.data?.cloudinaryConfigured));
      }
    } catch (err) {
      pushToast({
        title: "Error",
        description: err instanceof Error ? err.message : "Could not load banners",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadData();
    });
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(banner: BannerRow) {
    setEditing(banner);
    setForm({
      eyebrow: banner.eyebrow ?? "",
      title: banner.title,
      subtitle: banner.subtitle ?? "",
      image: banner.image,
      mobileImage: banner.mobileImage ?? "",
      buttonText: banner.buttonText ?? "",
      buttonLink: banner.buttonLink ?? "/shop",
      tag: banner.tag ?? "",
      badgeTitle: banner.badgeTitle ?? "",
      badgeSub: banner.badgeSub ?? "",
      accentColor: banner.accentColor ?? "#D4AF37",
      startsAt: toDateTimeLocal(banner.startsAt),
      expiresAt: toDateTimeLocal(banner.expiresAt),
      isActive: banner.isActive,
    });
    setModalOpen(true);
  }

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    field: "image" | "mobileImage",
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "crunch-and-clove/banners");
      const res = await fetch("/api/v1/admin/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Upload failed");
      }
      setForm((prev) => ({ ...prev, [field]: json.data.url }));
      pushToast({ title: "Image uploaded", type: "success" });
    } catch (err) {
      pushToast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not upload image",
        type: "error",
      });
    } finally {
      setUploadingField(null);
      e.target.value = "";
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const payload = {
        eyebrow: form.eyebrow.trim() || null,
        title: form.title,
        subtitle: form.subtitle.trim() || null,
        image: form.image.trim(),
        mobileImage: form.mobileImage.trim() || null,
        buttonText: form.buttonText.trim() || null,
        buttonLink: form.buttonLink.trim() || "/shop",
        tag: form.tag.trim() || null,
        badgeTitle: form.badgeTitle.trim() || null,
        badgeSub: form.badgeSub.trim() || null,
        accentColor: form.accentColor.trim() || "#D4AF37",
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        isActive: form.isActive,
      };

      const url = editing
        ? `/api/v1/admin/banners/${editing.id}`
        : "/api/v1/admin/banners";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save banner");
      }

      pushToast({
        title: editing ? "Banner updated" : "Banner created",
        description: "Storefront hero slides refreshed.",
        type: "success",
      });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      pushToast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Check form inputs",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(banner: BannerRow) {
    try {
      const res = await fetch(`/api/v1/admin/banners/${banner.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !banner.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update banner status");
      }
      pushToast({
        title: banner.isActive ? "Banner hidden" : "Banner activated",
        type: "success",
      });
      await loadData();
    } catch (err) {
      pushToast({
        title: "Error",
        description: err instanceof Error ? err.message : "Action failed",
        type: "error",
      });
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setBanners(next);

    try {
      const res = await fetch("/api/v1/admin/banners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: next.map((b) => b.id) }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to reorder banners");
      }
      setBanners(json.data.banners ?? next);
      pushToast({ title: "Slide order updated", type: "success" });
    } catch (err) {
      pushToast({
        title: "Reorder failed",
        description: err instanceof Error ? err.message : "Could not reorder",
        type: "error",
      });
      await loadData();
    }
  }

  async function handleDelete(banner: BannerRow) {
    const ok = await confirm({
      title: "Delete hero banner?",
      description: `Remove "${banner.title.replace(/\n/g, " ")}" from the storefront slider permanently.`,
      confirmLabel: "Delete Banner",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/banners/${banner.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete banner");
      }
      pushToast({ title: "Banner deleted", type: "success" });
      await loadData();
    } catch (err) {
      pushToast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete banner",
        type: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Hero &amp; Banners
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Manage homepage hero slider slides, images, CTA destinations, order,
            and scheduled visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-medium text-[#D4AF37] transition hover:bg-stone-800"
        >
          <Plus size={16} />
          Add Banner Slide
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white"
            />
          ))}
        </div>
      ) : banners.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d0c4] bg-white p-12 text-center">
          <ImageIcon className="mx-auto text-stone-400" size={32} />
          <p className="mt-3 text-base font-medium text-stone-900">
            No banners configured
          </p>
          <p className="mt-1 text-sm text-stone-500">
            Create your first hero slide to showcase Crunch &amp; Clove cashews.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-[#D4AF37]"
          >
            <Plus size={15} /> Create Banner
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {banners.map((banner, idx) => {
            const schedule = getScheduleState(banner);
            return (
              <div
                key={banner.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#e8e2d9] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-[#e8e2d9] bg-stone-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={banner.image}
                      alt={banner.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                      #{idx + 1}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${schedule.cls}`}
                      >
                        {schedule.label}
                      </span>
                      {banner.tag && (
                        <span className="rounded-full bg-[#faf8f3] px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                          {banner.tag}
                        </span>
                      )}
                      {banner.eyebrow && (
                        <span className="text-xs text-stone-500">
                          {banner.eyebrow}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1.5 text-base font-semibold text-stone-900">
                      {banner.title.replace(/\n/g, " — ")}
                    </h2>
                    {banner.subtitle && (
                      <p className="mt-0.5 line-clamp-2 max-w-2xl text-xs text-stone-500">
                        {banner.subtitle}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500">
                      <span>
                        CTA: <strong>{banner.buttonText || "Explore"}</strong> (
                        {banner.buttonLink || "/shop"})
                      </span>
                      {(banner.startsAt || banner.expiresAt) && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {banner.startsAt
                            ? new Date(banner.startsAt).toLocaleDateString("en-IN")
                            : "Now"}{" "}
                          →{" "}
                          {banner.expiresAt
                            ? new Date(banner.expiresAt).toLocaleDateString("en-IN")
                            : "No end"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Move slide up"
                    className="rounded-lg border border-[#e8e2d9] p-2 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === banners.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Move slide down"
                    className="rounded-lg border border-[#e8e2d9] p-2 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(banner)}
                    title={banner.isActive ? "Hide banner" : "Activate banner"}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    {banner.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                    {banner.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(banner)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(banner)}
                    aria-label="Delete banner"
                    className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e8e2d9] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e8e2d9] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-stone-900">
                  {editing ? "Edit Hero Slide" : "New Hero Slide"}
                </h2>
                <p className="text-xs text-stone-500">
                  Put a line break between top line and gold gradient accent line
                  in Heading.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Eyebrow Label
                  </label>
                  <input
                    type="text"
                    value={form.eyebrow}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, eyebrow: e.target.value }))
                    }
                    placeholder="Curated by Elite Bazaar"
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Accent Color (Hex)
                  </label>
                  <input
                    type="text"
                    value={form.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, accentColor: e.target.value }))
                    }
                    placeholder="#D4AF37"
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Heading (use newline for gold gradient second line) *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.title}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder={"A Taste of\nPure Indulgence."}
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.subtitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, subtitle: e.target.value }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Desktop Image URL *
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      required
                      value={form.image}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, image: e.target.value }))
                      }
                      placeholder="https://images.unsplash.com/..."
                      className="w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                    />
                    {cloudinaryEnabled && (
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
                        <Upload size={14} />
                        {uploadingField === "image" ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, "image")}
                        />
                      </label>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Mobile Image URL (Optional)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={form.mobileImage}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, mobileImage: e.target.value }))
                      }
                      placeholder="Defaults to desktop image"
                      className="w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                    />
                    {cloudinaryEnabled && (
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50">
                        <Upload size={14} />
                        {uploadingField === "mobileImage" ? "..." : "Upload"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, "mobileImage")}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    CTA Button Text
                  </label>
                  <input
                    type="text"
                    value={form.buttonText}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, buttonText: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    CTA Destination Link
                  </label>
                  <input
                    type="text"
                    value={form.buttonLink}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, buttonLink: e.target.value }))
                    }
                    placeholder="/shop"
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={form.tag}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, tag: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Badge Title
                  </label>
                  <input
                    type="text"
                    value={form.badgeTitle}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, badgeTitle: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Badge Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.badgeSub}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, badgeSub: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Schedule Start (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, startsAt: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700">
                    Schedule End (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, expiresAt: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-stone-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-stone-300"
                />
                Active on Storefront
              </label>

              <div className="flex justify-end gap-3 border-t border-[#e8e2d9] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#e8e2d9] px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-stone-900 px-5 py-2 text-sm font-medium text-[#D4AF37] hover:bg-stone-800 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

