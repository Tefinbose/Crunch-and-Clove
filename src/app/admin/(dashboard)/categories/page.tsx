import type { Metadata } from "next";
import CategoriesClient from "@/components/admin/categories/CategoriesClient";

export const instant = false;

export const metadata: Metadata = {
  title: "Categories | Crunch & Clove Admin",
};

export default function AdminCategoriesPage() {
  return <CategoriesClient />;
}
