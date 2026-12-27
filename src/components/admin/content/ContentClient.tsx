"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Globe, Plus, Save, Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";

type ContentPageRow = {
  id: string;
  slug: string;
  eyebrow: string | null;
  title: string;
  summary: string | null;
  sections: Array<{ heading: string; body: string }>;
  isPublished: boolean;
  updatedAt: string;
};

type SiteContentSettings = {
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  contactHours: string;
  contactGiftingNote: string;
  footerTagline: string;
  footerDescription: string;
  socialInstagramUrl: string | null;
  socialFacebookUrl: string | null;
};

const PAGE_LABELS: Record<string, string> = {
  about: "About Us",
  shipping: "Shipping Policy",
  returns: "Returns & Refunds",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
};

export default function ContentClient() {
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [tab, setTab] = useState<"pages" | "site">("pages");
  const [pages, setPages] = useState<ContentPageRow[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("about");
  const [pageForm, setPageForm] = useState<ContentPageRow | null>(null);
  const [siteForm, setSiteForm] = useState<SiteContentSettings | null>(null);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/admin/content", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load website content");
      }
      const loadedPages: ContentPageRow[] = json.data.pages ?? [];
      setPages(loadedPages);
      const firstMatch =
        loadedPages.find((p) => p.slug === selectedSlug) ?? loadedPages[0] ?? null;
      setPageForm(firstMatch);

      const s = json.data.siteSettings;
      if (s) {
        setSiteForm({
          supportEmail: s.supportEmail ?? "",
          supportPhone: s.supportPhone ?? "",
          businessAddress: s.businessAddress ?? "",
          contactHours: s.contactHours ?? "",
          contactGiftingNote: s.contactGiftingNote ?? "",
          footerTagline: s.footerTagline ?? "",
          footerDescription: s.footerDescription ?? "",
          socialInstagramUrl: s.socialInstagramUrl ?? "",
          socialFacebookUrl: s.socialFacebookUrl ?? "",
        });
      }
    } catch (err) {
      pushToast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load content",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast, selectedSlug]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadWorkspace();
    });
    return () => {
      cancelled = true;
    };
  }, [loadWorkspace]);

  function selectPage(slug: string) {
    setSelectedSlug(slug);
    const match = pages.find((p) => p.slug === slug);
    if (match) {
      setPageForm(JSON.parse(JSON.stringify(match)));
    }
  }

  async function savePage(e: React.FormEvent) {
    e.preventDefault();
    if (!pageForm || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "page",
          slug: pageForm.slug,
          eyebrow: pageForm.eyebrow,
          title: pageForm.title,
          summary: pageForm.summary,
          sections: pageForm.sections,
          isPublished: pageForm.isPublished,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Could not update page");
      }
      const updated: ContentPageRow = json.data.page;
      setPages((prev) =>
        prev.map((p) => (p.slug === updated.slug ? updated : p)),
      );
      setPageForm(updated);
      pushToast({
        title: `${PAGE_LABELS[updated.slug] || updated.title} saved`,
        description: "Storefront page content updated.",
        type: "success",
      });
    } catch (err) {
      pushToast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Invalid page data",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!siteForm || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "site",
          ...siteForm,
          socialInstagramUrl: siteForm.socialInstagramUrl?.trim() || null,
          socialFacebookUrl: siteForm.socialFacebookUrl?.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Could not save contact & footer details");
      }
      pushToast({
        title: "Contact & footer details saved",
        description: "Updated across header, footer, and contact page.",
        type: "success",
      });
    } catch (err) {
      pushToast({
        title: "Save failed",
        description:
          err instanceof Error ? err.message : "Check email and URL formats",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white" />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Website Content
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Edit storefront policy pages, brand story page, contact details, and
            footer links. HTML tags are stripped automatically for safety.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#e8e2d9] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab("pages")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              tab === "pages"
                ? "bg-stone-900 text-[#D4AF37]"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <FileText size={14} />
            Storefront Pages
          </button>
          <button
            type="button"
            onClick={() => setTab("site")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              tab === "site"
                ? "bg-stone-900 text-[#D4AF37]"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <Globe size={14} />
            Contact &amp; Footer
          </button>
        </div>
      </div>

      {tab === "pages" && pageForm && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-3">
            {pages.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => selectPage(p.slug)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition ${
                  pageForm.slug === p.slug
                    ? "border-stone-900 bg-stone-900 text-[#D4AF37]"
                    : "border-[#e8e2d9] bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                <span className="font-medium">
                  {PAGE_LABELS[p.slug] || p.title}
                </span>
                <span
                  className={`text-[10px] uppercase ${
                    pageForm.slug === p.slug
                      ? "text-[#D4AF37]/80"
                      : "text-stone-400"
                  }`}
                >
                  /{p.slug}
                </span>
              </button>
            ))}
          </div>

          <form
            onSubmit={savePage}
            className="space-y-5 rounded-2xl border border-[#e8e2d9] bg-white p-6 lg:col-span-9"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e8e2d9] pb-4">
              <div>
                <h2 className="text-lg font-semibold text-stone-900">
                  Editing /{pageForm.slug}
                </h2>
                <p className="text-xs text-stone-500">
                  Last updated{" "}
                  {new Date(pageForm.updatedAt).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-[#D4AF37] hover:bg-stone-800 disabled:opacity-60"
              >
                <Save size={15} />
                {saving ? "Saving..." : "Save Page"}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Eyebrow Label
                </label>
                <input
                  type="text"
                  value={pageForm.eyebrow ?? ""}
                  onChange={(e) =>
                    setPageForm({ ...pageForm, eyebrow: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Page Title *
                </label>
                <input
                  type="text"
                  required
                  value={pageForm.title}
                  onChange={(e) =>
                    setPageForm({ ...pageForm, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">
                Summary / Intro
              </label>
              <textarea
                rows={2}
                value={pageForm.summary ?? ""}
                onChange={(e) =>
                  setPageForm({ ...pageForm, summary: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900">
                  Page Sections
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setPageForm({
                      ...pageForm,
                      sections: [
                        ...pageForm.sections,
                        { heading: "New Section", body: "Section details..." },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e8e2d9] px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  <Plus size={14} /> Add Section
                </button>
              </div>

              {pageForm.sections.map((section, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-[#e8e2d9] bg-[#faf8f3] p-4"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      value={section.heading}
                      onChange={(e) => {
                        const next = [...pageForm.sections];
                        next[idx] = { ...next[idx], heading: e.target.value };
                        setPageForm({ ...pageForm, sections: next });
                      }}
                      placeholder="Section heading"
                      className="w-full rounded-lg border border-[#e8e2d9] bg-white px-3 py-1.5 text-sm font-medium"
                    />
                    {pageForm.sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setPageForm({
                            ...pageForm,
                            sections: pageForm.sections.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={section.body}
                    onChange={(e) => {
                      const next = [...pageForm.sections];
                      next[idx] = { ...next[idx], body: e.target.value };
                      setPageForm({ ...pageForm, sections: next });
                    }}
                    placeholder="Plain text paragraph..."
                    className="w-full rounded-lg border border-[#e8e2d9] bg-white px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={pageForm.isPublished}
                onChange={(e) =>
                  setPageForm({ ...pageForm, isPublished: e.target.checked })
                }
                className="h-4 w-4 rounded border-stone-300"
              />
              Published
            </label>
          </form>
        </div>
      )}

      {tab === "site" && siteForm && (
        <form
          onSubmit={saveSiteSettings}
          className="space-y-5 rounded-2xl border border-[#e8e2d9] bg-white p-6"
        >
          <div className="flex items-center justify-between border-b border-[#e8e2d9] pb-4">
            <h2 className="text-lg font-semibold text-stone-900">
              Contact Information &amp; Footer Copy
            </h2>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2 text-sm font-medium text-[#D4AF37] hover:bg-stone-800 disabled:opacity-60"
            >
              <Save size={15} />
              {saving ? "Saving..." : "Save Details"}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Support Email *
              </label>
              <input
                type="email"
                required
                value={siteForm.supportEmail}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, supportEmail: e.target.value })
                }
                placeholder="care@crunchandclove.in"
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Support Phone *
              </label>
              <input
                type="text"
                required
                value={siteForm.supportPhone}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, supportPhone: e.target.value })
                }
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Business Address *
              </label>
              <textarea
                rows={3}
                required
                value={siteForm.businessAddress}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, businessAddress: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Customer Care Hours *
                </label>
                <input
                  type="text"
                  required
                  value={siteForm.contactHours}
                  onChange={(e) =>
                    setSiteForm({ ...siteForm, contactHours: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Gifting &amp; Bulk Orders Note *
                </label>
                <input
                  type="text"
                  required
                  value={siteForm.contactGiftingNote}
                  onChange={(e) =>
                    setSiteForm({
                      ...siteForm,
                      contactGiftingNote: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Footer Tagline *
              </label>
              <input
                type="text"
                required
                value={siteForm.footerTagline}
                onChange={(e) =>
                  setSiteForm({ ...siteForm, footerTagline: e.target.value })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Footer Description *
              </label>
              <textarea
                rows={2}
                required
                value={siteForm.footerDescription}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    footerDescription: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Instagram URL (https://)
              </label>
              <input
                type="url"
                value={siteForm.socialInstagramUrl ?? ""}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialInstagramUrl: e.target.value,
                  })
                }
                placeholder="https://instagram.com/..."
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-700">
                Facebook URL (https://)
              </label>
              <input
                type="url"
                value={siteForm.socialFacebookUrl ?? ""}
                onChange={(e) =>
                  setSiteForm({
                    ...siteForm,
                    socialFacebookUrl: e.target.value,
                  })
                }
                placeholder="https://facebook.com/..."
                className="mt-1 w-full rounded-xl border border-[#e8e2d9] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

