import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATALOG_PRODUCTS, getProductBySlug } from "@/lib/catalog";
import ProductDetailClient from "@/components/store/ProductDetailClient";

export function generateStaticParams() {
  return CATALOG_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found | Crunch & Clove" };
  }
  return {
    title: `${product.name} | Crunch & Clove`,
    description: product.description,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const related = CATALOG_PRODUCTS.filter((p) => p.slug !== product.slug);

  return <ProductDetailClient product={product} related={related} />;
}

