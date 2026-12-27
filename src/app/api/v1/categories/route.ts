import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { getStorefrontCategories } from "@/lib/services/storefront-catalog.service";

export async function GET(request: NextRequest) {
  try {
    const homepageOnly = request.nextUrl.searchParams.get("homepage") === "true";
    const categories = await getStorefrontCategories({ homepageOnly });
    return apiSuccess({ categories }, "Categories fetched successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

