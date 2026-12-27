import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { getCurrentUser, requireAuth } from "@/lib/auth/session";
import {
  getPublicProductReviews,
  submitVerifiedProductReview,
} from "@/lib/services/review.service";
import { reviewSubmitSchema } from "@/lib/validations/content";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const currentUser = await getCurrentUser();
    const data = await getPublicProductReviews(slug, currentUser?.id);
    return apiSuccess(data, "Product reviews loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = reviewSubmitSchema.parse(body);

    const review = await submitVerifiedProductReview(user.id, slug, parsed);
    return apiSuccess(
      { review },
      "Thank you! Your verified review has been submitted for moderation.",
      201,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

