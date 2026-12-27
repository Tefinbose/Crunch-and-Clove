import type { Metadata } from "next";
import ProductsListClient from "@/components/admin/products/ProductsListClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Products | Crunch & Clove Admin",
};

export default function AdminProductsPage() {
  return <ProductsListClient />;
}
