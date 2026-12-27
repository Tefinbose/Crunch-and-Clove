import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import {
  getRelatedStorefrontProducts,
  getStorefrontProductBySlug,
} from "@/lib/services/storefront-catalog.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const product = await getStorefrontProductBySlug(slug);
    if (!product) {
      throw new AppError("NOT_FOUND", "Product not found", 404);
    }

    const related = await getRelatedStorefrontProducts(product.slug);
    return apiSuccess({ product, related }, "Product fetched successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

