"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import type {
  HomepageConfigDTO,
  HomepageSectionKey,
} from "@/lib/services/content.service";

type ProductSummary = {
  id: string;
  name: string;
  slug: string;
  status: string;
  isFeatured: boolean;
  categoryName: string;
};

type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  showOnHomepage: boolean;
};

const SECTION_LABELS: Record<HomepageSectionKey, string> = {
  hero: "Hero Slider & Marquee",
  categories: "Shop By Collection Grid",
  featured: "Featured Products Showcase",
  brandStory: "Brand Story & Philosophy",
};

export default function HomepageClient() {
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [config, setConfig] = useState<HomepageConfigDTO | null>(null);
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [featuredProductIds, setFeaturedProductIds] = useState<string[]>([]);
  const [homepageCategoryIds, setHomepageCategoryIds] = useState<string[]>([]);
  const [newMarquee, setNewMarquee] = useState("");

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/homepage", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load homepage config");
      }
      setConfig(json.data.config);
      const prods: ProductSummary[] = json.data.products ?? [];
      const cats: CategorySummary[] = json.data.categories ?? [];
      setProducts(prods);
      setCategories(cats);
      setFeaturedProductIds(prods.filter((p) => p.isFeatured).map((p) => p.id));
      setHomepageCategoryIds(
        cats.filter((c) => c.showOnHomepage).map((c) => c.id),
      );
    } catch (err) {
      pushToast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load homepage settings",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadWorkspace();
    });
    return () => {
      cancelled = true;
    };
  }, [loadWorkspace]);

  function moveSection(index: number, dir: -1 | 1) {
    if (!config) return;
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= config.sectionOrder.length) return;
    const nextOrder = [...config.sectionOrder];
    const [item] = nextOrder.splice(index, 1);
    nextOrder.splice(nextIdx, 0, item);
    setConfig({ ...config, sectionOrder: nextOrder });
  }

  function toggleVisibility(key: HomepageSectionKey) {
    if (!config) return;
    if (key === "hero") setConfig({ ...config, showHero: !config.showHero });
    if (key === "categories")
      setConfig({ ...config, showCategories: !config.showCategories });
    if (key === "featured")
      setConfig({ ...config, showFeatured: !config.showFeatured });
    if (key === "brandStory")
      setConfig({ ...config, showBrandStory: !config.showBrandStory });
  }

  function getVisibility(key: HomepageSectionKey) {
    if (!config) return true;
    if (key === "hero") return config.showHero;
    if (key === "categories") return config.showCategories;
    if (key === "featured") return config.showFeatured;
    return config.showBrandStory;
  }

  function toggleFeaturedProduct(id: string) {
    setFeaturedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleHomepageCategory(id: string) {
    setHomepageCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!config || saving) return;
    setSaving(true);

    try {
      const res = await fetch("/api/v1/admin/homepage", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...config,
          featuredProductIds,
          homepageCategoryIds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to save homepage settings");
      }
      setConfig(json.data.config);
      pushToast({
        title: "Homepage updated",
        description: "Storefront sections, copy, and featured items synced.",
        type: "success",
      });
    } catch (err) {
      pushToast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Could not save changes",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !config) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white"
          />
        ))}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Homepage Management
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Control homepage section visibility, display order, featured picks,
            announcement strip, trust items, and brand story copy.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-[#D4AF37] transition hover:bg-stone-800 disabled:opacity-60"
        >
          <Save size={16} />
          {saving ? "Saving..." : "Save Homepage Changes"}
        </button>
      </div>

      {/* 1. Announcement & Section Order */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">
            Top Announcement Bar
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Displayed above the sticky header across the customer storefront.
          </p>
          <input
            type="text"
            required
            maxLength={140}
            value={config.announcementText}
            onChange={(e) =>
              setConfig({ ...config, announcementText: e.target.value })
            }
            className="mt-3 w-full rounded-xl border border-[#e8e2d9] px-3.5 py-2.5 text-sm"
          />

          <h3 className="mt-6 text-sm font-semibold text-stone-900">
            Hero Trust Strip (3 Highlights)
          </h3>
          <div className="mt-3 space-y-3">
            {config.trustStripItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={item.title}
                  onChange={(e) => {
                    const next = [...config.trustStripItems];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setConfig({ ...config, trustStripItems: next });
                  }}
                  placeholder="Title"
                  className="rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  required
                  value={item.subtitle}
                  onChange={(e) => {
                    const next = [...config.trustStripItems];
                    next[idx] = { ...next[idx], subtitle: e.target.value };
                    setConfig({ ...config, trustStripItems: next });
                  }}
                  placeholder="Subtitle"
                  className="rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6">
          <h2 className="text-base font-semibold text-stone-900">
            Section Order &amp; Visibility
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Reorder or toggle visibility of sections on the homepage.
          </p>

          <div className="mt-4 space-y-2.5">
            {config.sectionOrder.map((key, idx) => {
              const visible = getVisibility(key);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-xl border border-[#e8e2d9] bg-[#faf8f3] px-4 py-3"
                >
                  <label className="flex items-center gap-3 text-sm font-medium text-stone-800">
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={() => toggleVisibility(key)}
                      className="h-4 w-4 rounded border-stone-300"
                    />
                    {SECTION_LABELS[key]}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded-lg border border-[#e8e2d9] bg-white p-1.5 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === config.sectionOrder.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded-lg border border-[#e8e2d9] bg-white p-1.5 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
                    >
                      <ArrowDown size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <h3 className="mt-6 text-sm font-semibold text-stone-900">
            Hero Promotional Marquee Items
          </h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {config.marqueeItems.map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e8e2d9] bg-[#faf8f3] px-3 py-1 text-xs font-medium text-stone-700"
              >
                {item}
                {config.marqueeItems.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        marqueeItems: config.marqueeItems.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-stone-400 hover:text-red-600"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={newMarquee}
              onChange={(e) => setNewMarquee(e.target.value)}
              placeholder="Add marquee flavour..."
              className="w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                const val = newMarquee.trim();
                if (!val || config.marqueeItems.length >= 10) return;
                setConfig({
                  ...config,
                  marqueeItems: [...config.marqueeItems, val],
                });
                setNewMarquee("");
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#e8e2d9] px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Plus size={14} /> Add
            </button>
          </div>
        </div>
      </div>

      {/* 2. Featured Products & Homepage Categories */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-stone-900">
                Categories Section &amp; Visibility
              </h2>
              <p className="text-xs text-stone-500">
                Select which collections appear on the homepage.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Eyebrow
              </label>
              <input
                type="text"
                value={config.categoriesEyebrow}
                onChange={(e) =>
                  setConfig({ ...config, categoriesEyebrow: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Heading
              </label>
              <input
                type="text"
                value={config.categoriesHeading}
                onChange={(e) =>
                  setConfig({ ...config, categoriesHeading: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600">
              Description
            </label>
            <input
              type="text"
              value={config.categoriesDescription}
              onChange={(e) =>
                setConfig({ ...config, categoriesDescription: e.target.value })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2 pt-2">
            {categories.map((cat) => (
              <label
                key={cat.id}
                className="flex items-center justify-between rounded-xl border border-[#e8e2d9] px-3.5 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={homepageCategoryIds.includes(cat.id)}
                    onChange={() => toggleHomepageCategory(cat.id)}
                    className="h-4 w-4 rounded border-stone-300"
                  />
                  <span className="font-medium text-stone-800">{cat.name}</span>
                </span>
                <span className="text-xs text-stone-400">
                  {cat.isActive ? "Active" : "Hidden"}
                </span>
              </label>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Featured Products Showcase
            </h2>
            <p className="text-xs text-stone-500">
              Only published featured products display to customers.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Eyebrow
              </label>
              <input
                type="text"
                value={config.featuredEyebrow}
                onChange={(e) =>
                  setConfig({ ...config, featuredEyebrow: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Heading
              </label>
              <input
                type="text"
                value={config.featuredHeading}
                onChange={(e) =>
                  setConfig({ ...config, featuredHeading: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Max Items
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={config.featuredLimit}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    featuredLimit: Math.max(1, Math.min(12, Number(e.target.value) || 4)),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="max-h-56 space-y-2 overflow-y-auto pt-1">
            {products.map((prod) => (
              <label
                key={prod.id}
                className="flex items-center justify-between rounded-xl border border-[#e8e2d9] px-3.5 py-2.5 text-sm"
              >
                <span className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={featuredProductIds.includes(prod.id)}
                    onChange={() => toggleFeaturedProduct(prod.id)}
                    className="h-4 w-4 rounded border-stone-300"
                  />
                  <span className="font-medium text-stone-800">{prod.name}</span>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    prod.status === "ACTIVE"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-stone-100 text-stone-500"
                  }`}
                >
                  {prod.status}
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Brand Story */}
      <div className="rounded-2xl border border-[#e8e2d9] bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-stone-900">
          Brand Story Section
        </h2>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Eyebrow
            </label>
            <input
              type="text"
              value={config.brandStory.eyebrow}
              onChange={(e) =>
                setConfig({
                  ...config,
                  brandStory: { ...config.brandStory, eyebrow: e.target.value },
                })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Heading Line 1
            </label>
            <input
              type="text"
              value={config.brandStory.headingTop}
              onChange={(e) =>
                setConfig({
                  ...config,
                  brandStory: { ...config.brandStory, headingTop: e.target.value },
                })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Heading Gold Accent Line
            </label>
            <input
              type="text"
              value={config.brandStory.headingAccent}
              onChange={(e) =>
                setConfig({
                  ...config,
                  brandStory: {
                    ...config.brandStory,
                    headingAccent: e.target.value,
                  },
                })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-stone-600">
              Story Paragraph
            </label>
            <textarea
              rows={3}
              value={config.brandStory.paragraph}
              onChange={(e) =>
                setConfig({
                  ...config,
                  brandStory: { ...config.brandStory, paragraph: e.target.value },
                })
              }
              className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-stone-600">
                Arch Showcase Image URL
              </label>
              <input
                type="text"
                value={config.brandStory.image}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    brandStory: { ...config.brandStory, image: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={config.brandStory.ctaLabel}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    brandStory: { ...config.brandStory, ctaLabel: e.target.value },
                  })
                }
                placeholder="CTA Label"
                className="rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={config.brandStory.ctaLink}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    brandStory: { ...config.brandStory, ctaLink: e.target.value },
                  })
                }
                placeholder="/about"
                className="rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={config.brandStory.pillarsLine}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    brandStory: {
                      ...config.brandStory,
                      pillarsLine: e.target.value,
                    },
                  })
                }
                placeholder="Quality / Purity / Goodness"
                className="rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {config.brandStory.values.map((v, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-[#e8e2d9] bg-[#faf8f3] p-4 space-y-2"
            >
              <input
                type="text"
                value={v.title}
                onChange={(e) => {
                  const next = [...config.brandStory.values];
                  next[idx] = { ...next[idx], title: e.target.value };
                  setConfig({
                    ...config,
                    brandStory: { ...config.brandStory, values: next },
                  });
                }}
                placeholder="Value Title"
                className="w-full rounded-lg border border-[#e8e2d9] bg-white px-3 py-1.5 text-sm font-medium"
              />
              <textarea
                rows={2}
                value={v.description}
                onChange={(e) => {
                  const next = [...config.brandStory.values];
                  next[idx] = { ...next[idx], description: e.target.value };
                  setConfig({
                    ...config,
                    brandStory: { ...config.brandStory, values: next },
                  });
                }}
                placeholder="Value Description"
                className="w-full rounded-lg border border-[#e8e2d9] bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}

