import type { Metadata } from "next";
import ReviewsClient from "@/components/admin/reviews/ReviewsClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Customer Reviews | Crunch & Clove Admin",
};

export default function AdminReviewsPage() {
  return <ReviewsClient />;
}
