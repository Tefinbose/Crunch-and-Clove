import type { Metadata } from "next";
import ProductEditorClient from "@/components/admin/products/ProductEditorClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Add Product | Crunch & Clove Admin",
};

export default function AdminNewProductPage() {
  return <ProductEditorClient mode="create" />;
}
