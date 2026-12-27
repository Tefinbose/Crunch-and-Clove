import type { Metadata } from "next";
import ProductEditorClient from "@/components/admin/products/ProductEditorClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Edit Product | Crunch & Clove Admin",
};

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductEditorClient mode="edit" productId={id} />;
}
