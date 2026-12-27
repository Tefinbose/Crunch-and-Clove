import { connection } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getLiveActiveStorefrontBanners } from "@/lib/services/banner.service";
import { getStorefrontHomepageConfig } from "@/lib/services/content.service";
import {
  getFeaturedStorefrontProducts,
  getStorefrontCategories,
} from "@/lib/services/storefront-catalog.service";

export async function GET() {
  try {
    await connection();
    const [config, bannerSnapshot, categories, featuredProducts] =
      await Promise.all([
        getStorefrontHomepageConfig(),
        getLiveActiveStorefrontBanners(),
        getStorefrontCategories({ homepageOnly: true }),
        getFeaturedStorefrontProducts(),
      ]);

    return apiSuccess(
      {
        config,
        banners: bannerSnapshot.banners,
        categories,
        featuredProducts: featuredProducts.slice(0, config.featuredLimit),
      },
      "Homepage content loaded successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
