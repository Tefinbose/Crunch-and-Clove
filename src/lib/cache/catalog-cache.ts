import { revalidatePath, revalidateTag } from "next/cache";

export const CATALOG_CACHE_TAGS = {
  products: "storefront-products",
  categories: "storefront-categories",
} as const;

export function invalidateCatalogCache(productSlug?: string) {
  revalidateTag(CATALOG_CACHE_TAGS.products, { expire: 0 });
  revalidateTag(CATALOG_CACHE_TAGS.categories, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/shop");
  if (productSlug) {
    revalidatePath(`/shop/${productSlug}`);
  }
}

