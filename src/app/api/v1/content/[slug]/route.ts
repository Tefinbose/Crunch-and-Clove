import { NextRequest } from "next/server";
import { AppError, apiSuccess, handleApiError } from "@/lib/api/response";
import {
  ensureValidContentSlug,
  getStorefrontContentPage,
} from "@/lib/services/content.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    ensureValidContentSlug(slug);
    const page = await getStorefrontContentPage(slug);
    if (!page) {
      throw new AppError("NOT_FOUND", "Content page not found or unpublished", 404);
    }
    return apiSuccess({ page }, "Content page loaded successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

