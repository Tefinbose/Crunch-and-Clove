import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getStorefrontProducts } from "@/lib/services/storefront-catalog.service";

export async function GET(request: NextRequest) {
  try {
    const category = request.nextUrl.searchParams.get("category") ?? undefined;
    const search = request.nextUrl.searchParams.get("q") ?? undefined;
    const featuredOnly = request.nextUrl.searchParams.get("featured") === "true";

    const products = await getStorefrontProducts({
      categorySlug: category,
      search,
      featuredOnly,
    });

    return apiSuccess(
      { products },
      "Products fetched successfully",
      200,
      { total: products.length },
    );
  } catch (error) {
    return handleApiError(error);
  }
}

