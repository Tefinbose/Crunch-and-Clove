"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  EyeOff,
  Search,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/admin/shared/ToastProvider";
import { useConfirmDialog } from "@/components/admin/shared/ConfirmDialog";

type AdminReviewRow = {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  userId: string;
  customerName: string;
  customerEmail: string | null;
  rating: number;
  title: string | null;
  comment: string | null;
  isApproved: boolean;
  verifiedPurchase: boolean;
  createdAt: string;
};

export default function ReviewsClient() {
  const { pushToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [summary, setSummary] = useState({
    totalAll: 0,
    approvedCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved">(
    "all",
  );
  const [ratingFilter, setRatingFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadReviews = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("page", String(page));
      if (ratingFilter) params.set("rating", ratingFilter);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/v1/admin/reviews?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load reviews");
      }
      setReviews(json.data.items ?? []);
      setSummary(
        json.data.summary ?? {
          totalAll: 0,
          approvedCount: 0,
          pendingCount: 0,
        },
      );
      setTotalPages(json.meta?.totalPages ?? 1);
    } catch (err) {
      pushToast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Could not load reviews",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [page, pushToast, ratingFilter, search, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) void loadReviews();
    });
    return () => {
      cancelled = true;
    };
  }, [loadReviews]);

  async function handleModeration(review: AdminReviewRow, approve: boolean) {
    try {
      const res = await fetch(`/api/v1/admin/reviews/${review.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: approve }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update review");
      }
      pushToast({
        title: approve ? "Review approved" : "Review hidden",
        type: "success",
      });
      await loadReviews();
    } catch (err) {
      pushToast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error moderating review",
        type: "error",
      });
    }
  }

  async function handleDelete(review: AdminReviewRow) {
    const ok = await confirm({
      title: "Delete customer review?",
      description: `Permanently delete ${review.customerName}'s review for ${review.productName}?`,
      confirmLabel: "Delete Review",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/v1/admin/reviews/${review.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete review");
      }
      pushToast({ title: "Review deleted", type: "success" });
      await loadReviews();
    } catch (err) {
      pushToast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Could not delete",
        type: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Customer Reviews
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Moderate verified buyer reviews before they appear on product detail
          pages.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
            Total Reviews
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.totalAll}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-amber-600">
            Pending / Hidden
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#e8e2d9] bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
            Published
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {summary.approvedCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8e2d9] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "pending", "approved"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(status);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium capitalize transition ${
                statusFilter === status
                  ? "bg-stone-900 text-[#D4AF37]"
                  : "bg-[#faf8f3] text-stone-600 hover:bg-stone-100"
              }`}
            >
              {status === "pending" ? "Pending / Hidden" : status}
            </button>
          ))}

          <select
            value={ratingFilter}
            onChange={(e) => {
              setPage(1);
              setRatingFilter(e.target.value);
            }}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3 py-2 text-xs text-stone-700"
          >
            <option value="">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search customer, product, text..."
            className="w-full rounded-xl border border-[#e8e2d9] py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-[#e8e2d9] bg-white"
            />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d8d0c4] bg-white p-12 text-center">
          <Star className="mx-auto text-stone-400" size={30} />
          <p className="mt-3 font-medium text-stone-900">No reviews found</p>
          <p className="mt-1 text-sm text-stone-500">
            Verified customer reviews will appear here for moderation.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e8e2d9] bg-white p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < review.rating ? "currentColor" : "none"}
                      />
                    ))}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      review.isApproved
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {review.isApproved ? "Approved" : "Pending / Hidden"}
                  </span>
                  {review.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                      <ShieldCheck size={12} className="text-emerald-600" />
                      Verified Purchase
                    </span>
                  )}
                </div>

                <div>
                  <Link
                    href={`/shop/${review.productSlug}`}
                    target="_blank"
                    className="text-sm font-semibold text-stone-900 hover:text-[#A87C1D]"
                  >
                    {review.productName}
                  </Link>
                  {review.title && (
                    <p className="mt-1 text-sm font-medium text-stone-800">
                      “{review.title}”
                    </p>
                  )}
                  {review.comment && (
                    <p className="mt-1 max-w-3xl text-xs leading-relaxed text-stone-600">
                      {review.comment}
                    </p>
                  )}
                </div>

                <p className="text-[11px] text-stone-500">
                  By <strong>{review.customerName}</strong>{" "}
                  {review.customerEmail ? `(${review.customerEmail})` : ""} ·{" "}
                  {new Date(review.createdAt).toLocaleString("en-IN")}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {!review.isApproved ? (
                  <button
                    type="button"
                    onClick={() => handleModeration(review, true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 size={14} /> Approve
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleModeration(review, false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e8e2d9] px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
                  >
                    <EyeOff size={14} /> Hide
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(review)}
                  aria-label="Delete review"
                  className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-xl border border-[#e8e2d9] bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

