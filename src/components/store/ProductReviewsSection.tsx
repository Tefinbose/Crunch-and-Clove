"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, ShieldCheck, Star } from "lucide-react";
import type { PublicProductReviewsPayload } from "@/lib/services/review.service";

type ViewerReviewState = {
  isAuthenticated: boolean;
  canReview: boolean;
  hasReviewed: boolean;
  existingReview: {
    id: string;
    rating: number;
    title: string | null;
    comment: string | null;
    isApproved: boolean;
  } | null;
};

export default function ProductReviewsSection({
  productSlug,
  productName,
  initialData,
}: {
  productSlug: string;
  productName: string;
  initialData: PublicProductReviewsPayload;
}) {
  const [data, setData] = useState<PublicProductReviewsPayload>(initialData);
  const [viewer, setViewer] = useState<ViewerReviewState | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadViewerContext() {
      try {
        const res = await fetch(
          `/api/v1/products/${encodeURIComponent(productSlug)}/reviews`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (!cancelled && res.ok && json?.success && json?.data) {
          setData({
            averageRating: json.data.averageRating ?? 0,
            reviewCount: json.data.reviewCount ?? 0,
            reviews: json.data.reviews ?? [],
          });
          if (json.data.viewer) {
            setViewer(json.data.viewer);
          }
        }
      } catch {
        // Keep initial SSR review data on transient fetch failure
      }
    }
    loadViewerContext();
    return () => {
      cancelled = true;
    };
  }, [productSlug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(
        `/api/v1/products/${encodeURIComponent(productSlug)}/reviews`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rating,
            title: title.trim() || null,
            comment,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setError(json?.message || "Could not submit your review.");
        return;
      }

      setSuccessMsg(
        json.message || "Thank you! Your verified review is awaiting moderation.",
      );
      setViewer((prev) =>
        prev
          ? {
            ...prev,
            canReview: false,
            hasReviewed: true,
            existingReview: {
              id: json.data.review.id,
              rating: json.data.review.rating,
              title: json.data.review.title,
              comment: json.data.review.comment,
              isApproved: Boolean(json.data.review.isApproved),
            },
          }
          : prev,
      );
      setTitle("");
      setComment("");
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="reviews"
      className="border-t border-[#D4AF37]/15 bg-[#0B0B0B] px-5 py-16 text-white sm:px-8 lg:px-16"
    >
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/10 pb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[4px] text-[#D4AF37]">
              Verified Tasting Notes
            </p>
            <h2 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
              Customer Reviews
            </h2>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-[#D4AF37]/30 bg-white/[0.03] px-5 py-3">
            <div className="flex items-center gap-1 text-[#D4AF37]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={16}
                  fill={
                    i < Math.round(data.averageRating) ? "currentColor" : "none"
                  }
                />
              ))}
            </div>
            <div>
              <p className="font-heading text-xl font-semibold tabular-nums text-white">
                {data.reviewCount > 0 ? data.averageRating.toFixed(1) : "—"}
                <span className="text-xs font-normal text-white/50"> / 5</span>
              </p>
              <p className="text-[11px] text-white/50">
                {data.reviewCount}{" "}
                {data.reviewCount === 1 ? "verified review" : "verified reviews"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-12">
          {/* Left: Review Eligibility & Form */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
              <h3 className="font-heading text-xl font-semibold text-white">
                Share Your Experience
              </h3>
              <p className="mt-2 text-xs leading-6 text-white/55">
                Only customers who have purchased {productName} can submit a
                verified review.
              </p>

              {successMsg && (
                <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-300">
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 size={15} />
                    {successMsg}
                  </p>
                </div>
              )}

              {viewer === null ? (
                <p className="mt-5 text-xs text-white/40">
                  Checking purchase verification...
                </p>
              ) : !viewer.isAuthenticated ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-5">
                  <p className="text-xs leading-6 text-white/65">
                    Sign in to your account to verify your purchase and rate
                    this pack.
                  </p>
                  <Link
                    href={`/account/login?next=${encodeURIComponent(`/shop/${productSlug}#reviews`)}`}
                    className="mt-4 inline-flex items-center justify-center rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:bg-[#F0D77A]"
                  >
                    Sign In to Review
                  </Link>
                </div>
              ) : viewer.hasReviewed && viewer.existingReview ? (
                <div className="mt-6 rounded-2xl border border-[#D4AF37]/30 bg-black/30 p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#D4AF37]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={
                            i < viewer.existingReview!.rating
                              ? "currentColor"
                              : "none"
                          }
                        />
                      ))}
                    </div>
                    <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase tracking-[1.5px] text-white/70">
                      {viewer.existingReview.isApproved
                        ? "Published"
                        : "Pending Approval"}
                    </span>
                  </div>
                  {viewer.existingReview.title && (
                    <p className="mt-3 text-sm font-semibold text-white">
                      {viewer.existingReview.title}
                    </p>
                  )}
                  {viewer.existingReview.comment && (
                    <p className="mt-1.5 text-xs leading-6 text-white/65">
                      {viewer.existingReview.comment}
                    </p>
                  )}
                </div>
              ) : !viewer.canReview ? (
                <div className="mt-6 rounded-2xl border border-white/10 bg-black/30 p-5">
                  <p className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                    <ShieldCheck size={15} />
                    Verified Buyers Only
                  </p>
                  <p className="mt-2 text-xs leading-6 text-white/55">
                    Only customers with a completed/delivered order containing{" "}
                    {productName} can submit a verified buyer review.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {error && (
                    <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                      {error}
                    </p>
                  )}

                  <div>
                    <p className="text-[11px] uppercase tracking-[2px] text-white/55">
                      Your Rating
                    </p>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
                          className="rounded-lg p-1 text-[#D4AF37] transition hover:scale-110"
                        >
                          <Star
                            size={20}
                            fill={value <= rating ? "currentColor" : "none"}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-title"
                      className="block text-[11px] uppercase tracking-[2px] text-white/55"
                    >
                      Headline (Optional)
                    </label>
                    <input
                      id="review-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={120}
                      placeholder="Crisp roast and bold spice"
                      className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-comment"
                      className="block text-[11px] uppercase tracking-[2px] text-white/55"
                    >
                      Review
                    </label>
                    <textarea
                      id="review-comment"
                      rows={4}
                      required
                      minLength={5}
                      maxLength={1500}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your thoughts on crunch, freshness, and seasoning..."
                      className="mt-2 w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#D4AF37] to-[#F0D77A] px-6 py-3 text-xs font-semibold uppercase tracking-[2px] text-black transition hover:shadow-[0_10px_30px_-8px_rgba(212,175,55,0.65)] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Verified Review"
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: Approved Reviews List */}
          <div className="lg:col-span-7">
            {data.reviews.length === 0 ? (
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-10 text-center">
                <p className="font-heading text-xl font-semibold text-white">
                  No published reviews yet
                </p>
                <p className="mt-2 text-xs text-white/50">
                  Be the first verified buyer to review {productName}.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {data.reviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-3xl border border-white/10 bg-white/[0.03] p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-0.5 text-[#D4AF37]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={14}
                              fill={i < review.rating ? "currentColor" : "none"}
                            />
                          ))}
                        </div>
                        {review.verifiedPurchase && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[1.5px] text-emerald-300">
                            <ShieldCheck size={11} />
                            Verified Buyer
                          </span>
                        )}
                      </div>
                      <time className="text-[11px] text-white/40">
                        {new Date(review.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </time>
                    </div>

                    {review.title && (
                      <h3 className="mt-3 font-heading text-lg font-semibold text-white">
                        {review.title}
                      </h3>
                    )}
                    {review.comment && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-7 text-white/70">
                        {review.comment}
                      </p>
                    )}

                    <p className="mt-4 text-xs font-medium text-[#D4AF37]/85">
                      — {review.customerName}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

