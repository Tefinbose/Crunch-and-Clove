import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/components/store/ProductDetailClient";
import {
  getRelatedStorefrontProducts,
  getStorefrontProductBySlug,
} from "@/lib/services/storefront-catalog.service";
import { getPublicProductReviews } from "@/lib/services/review.service";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found | Crunch & Clove" };
  }
  return {
    title: product.metaTitle ?? `${product.name} | Crunch & Clove`,
    description:
      product.metaDescription ??
      product.shortDescription ??
      product.description,
  };
}

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getStorefrontProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [related, reviews] = await Promise.all([
    getRelatedStorefrontProducts(product.slug),
    getPublicProductReviews(product.slug),
  ]);

  return (
    <ProductDetailClient
      product={product}
      related={related}
      initialReviews={{
        averageRating: reviews.averageRating,
        reviewCount: reviews.reviewCount,
        reviews: reviews.reviews,
      }}
    />
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#0B0B0B] px-5 py-24 text-center text-sm text-white/50">
          Loading product details...
        </div>
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}
