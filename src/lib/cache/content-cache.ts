import { revalidatePath, revalidateTag } from "next/cache";

export const CONTENT_CACHE_TAGS = {
  banners: "storefront-banners",
  homepage: "storefront-homepage",
  contentPages: "storefront-content-pages",
  siteSettings: "storefront-site-settings",
  reviews: "storefront-reviews",
} as const;

export function invalidateBannersCache() {
  revalidateTag(CONTENT_CACHE_TAGS.banners, { expire: 0 });
  revalidatePath("/");
}

export function invalidateHomepageCache() {
  revalidateTag(CONTENT_CACHE_TAGS.homepage, { expire: 0 });
  revalidateTag(CONTENT_CACHE_TAGS.siteSettings, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
}

export function invalidateContentPageCache(slug?: string) {
  revalidateTag(CONTENT_CACHE_TAGS.contentPages, { expire: 0 });
  if (slug) {
    revalidatePath(`/${slug}`);
  } else {
    revalidatePath("/about");
    revalidatePath("/shipping");
    revalidatePath("/returns");
    revalidatePath("/privacy");
    revalidatePath("/terms");
  }
}

export function invalidateSiteSettingsCache() {
  revalidateTag(CONTENT_CACHE_TAGS.siteSettings, { expire: 0 });
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/contact");
}

export function invalidateReviewsCache(productSlug?: string) {
  revalidateTag(CONTENT_CACHE_TAGS.reviews, { expire: 0 });
  if (productSlug) {
    revalidatePath(`/shop/${productSlug}`);
  }
  revalidatePath("/shop");
}

