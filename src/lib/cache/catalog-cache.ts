import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_CACHE_TAGS } from "@/lib/cache/content-cache";

export const CATALOG_CACHE_TAGS = {
  products: "storefront-products",
  categories: "storefront-categories",
} as const;

export function invalidateCatalogCache(productSlug?: string) {
  revalidateTag(CATALOG_CACHE_TAGS.products, { expire: 0 });
  revalidateTag(CATALOG_CACHE_TAGS.categories, { expire: 0 });
  revalidateTag(CONTENT_CACHE_TAGS.homepage, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/", "page");
  revalidatePath("/shop", "page");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/api/v1/products");
  revalidatePath("/api/v1/categories");
  revalidatePath("/api/v1/homepage");
  if (productSlug) {
    revalidatePath(`/shop/${productSlug}`, "page");
  }
}

